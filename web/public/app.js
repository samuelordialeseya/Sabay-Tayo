/* ==========================================================
   SABAY TAYO? — VISUAL NOVEL WEB / PWA ENGINE
   ========================================================== */

(() => {
  const D = window.SabayData;

  // ==================== AUDIO MANAGER (WEB AUDIO MULTI-BUS MIXER) ====================
  const AUDIO_PREFS_KEY = 'sabay_tayo_audio_prefs_v1';
  const DEFAULT_AUDIO_PREFS = {
    master: 1.0,
    music: 1.0,
    ambient: 1.0,
    voice: 1.0,
    sfx: 1.0,
    muted: false,
    musicMuted: false,
    voiceDucking: true
  };

  class AudioEngine {
    constructor() {
      this.prefs = this.loadPrefs();
      this.unlocked = false;
      this.currentBgmUrl = null;
      this.ambientActive = false;
      this.isDucking = false;
      this.bgmFadeMultiplier = 1.0;
      this.bgmSwitchToken = 0;

      // Base reference levels (at 100% user slider)
      this.BASE_BGM = 0.085;
      // Bring the louder masters down to the level of the menu and ending cues.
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

      // HTMLAudioElements for streaming long tracks (BGM, rain loop, VO)
      this.bgm = new Audio();
      this.bgm.loop = true;
      this.bgm.preload = 'auto';

      this.ambient = new Audio(D.BGM.AMBIENT);
      this.ambient.loop = true;
      this.ambient.preload = 'auto';

      this.voice = new Audio();
      this.voice.preload = 'auto';

      // Web Audio nodes (initialized on unlock so iOS/mobile volume works)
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

      // Voiceover ducking hooks
      this.voice.addEventListener('ended', () => this.setDucking(false));
      this.voice.addEventListener('error', () => this.setDucking(false));

      this.applyFallbackVolumes();
    }

    loadPrefs() {
      try {
        const raw = localStorage.getItem(AUDIO_PREFS_KEY);
        if (!raw) return { ...DEFAULT_AUDIO_PREFS };
        const parsed = JSON.parse(raw);
        return {
          master: this.clamp01(parsed.master, DEFAULT_AUDIO_PREFS.master),
          music: this.clamp01(parsed.music, DEFAULT_AUDIO_PREFS.music),
          ambient: this.clamp01(parsed.ambient, DEFAULT_AUDIO_PREFS.ambient),
          voice: this.clamp01(parsed.voice, DEFAULT_AUDIO_PREFS.voice),
          sfx: this.clamp01(parsed.sfx, DEFAULT_AUDIO_PREFS.sfx),
          muted: Boolean(parsed.muted),
          musicMuted: Boolean(parsed.musicMuted),
          voiceDucking: parsed.voiceDucking !== undefined ? Boolean(parsed.voiceDucking) : true
        };
      } catch {
        return { ...DEFAULT_AUDIO_PREFS };
      }
    }

    savePrefs() {
      try {
        localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(this.prefs));
      } catch {
        // Ignore storage quota / private mode errors
      }
    }

    clamp01(val, fallback) {
      const n = Number(val);
      if (!Number.isFinite(n)) return fallback;
      return Math.max(0, Math.min(1, n));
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

        // Route HTMLMediaElements into Web Audio GainNodes (fixes iOS read-only audio.volume)
        this.ctx.createMediaElementSource(this.bgm).connect(this.bgmGain);
        this.ctx.createMediaElementSource(this.ambient).connect(this.ambientGain);
        this.ctx.createMediaElementSource(this.voice).connect(this.voiceGain);

        // Keep element volumes at 1.0 when Web Audio owns gain staging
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
        if (this.currentBgmUrl && !this.prefs.muted && !this.prefs.musicMuted && this.bgm.paused) {
          this.bgm.play().catch(() => {});
        }
        if (this.ambientActive && !this.prefs.muted && this.ambient.paused) {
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
      return (this.musicTrim.get(filename) || 1) * this.BASE_BGM * this.prefs.music * this.bgmFadeMultiplier * duck;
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
      this.bgmGain.gain.setTargetAtTime(this.getEffectiveBgmGain(), now, tau);
      this.ambientGain.gain.setTargetAtTime(this.getEffectiveAmbientGain(), now, tau);
    }

    setChannelVolume(channel, value01) {
      if (!(channel in this.prefs)) return;
      this.prefs[channel] = this.clamp01(value01, 1.0);
      this.savePrefs();
      this.applyGains(false);
    }

    setVoiceDucking(enabled) {
      this.prefs.voiceDucking = Boolean(enabled);
      this.savePrefs();
      this.applyGains(false);
    }

    resetPrefs() {
      this.prefs = { ...DEFAULT_AUDIO_PREFS };
      this.savePrefs();
      this.applyGains(false);
      this.syncButtons();
    }

    setMuted(m) {
      this.prefs.muted = Boolean(m);
      this.savePrefs();
      this.applyGains(false);
      if (!this.prefs.muted && this.unlocked) {
        if (this.currentBgmUrl && !this.prefs.musicMuted && this.bgm.paused) {
          this.bgm.play().catch(() => {});
        }
        if (this.ambientActive && this.ambient.paused) {
          this.ambient.play().catch(() => {});
        }
      }
      this.syncButtons();
    }

    toggleMute() {
      this.setMuted(!this.prefs.muted);
    }

    toggleMusic() {
      this.prefs.musicMuted = !this.prefs.musicMuted;
      this.savePrefs();
      this.applyGains(false);
      if (!this.prefs.muted && !this.prefs.musicMuted && this.unlocked && this.currentBgmUrl && this.bgm.paused) {
        this.bgm.play().catch(() => {});
      }
      this.syncButtons();
    }

    syncButtons() {
      const label = this.prefs.muted ? 'Sound: OFF' : 'Sound: ON';
      document.getElementById('btn-vn-mute').textContent = label;
      const musicBtn = document.getElementById('btn-music');
      if (musicBtn) {
        musicBtn.textContent = (this.prefs.muted || this.prefs.musicMuted) ? 'Music: OFF' : 'Music: ON';
      }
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
          this.bgmFadeMultiplier = 0.0;
          const now = this.ctx.currentTime;
          this.bgmGain.gain.cancelScheduledValues(now);
          this.bgmGain.gain.setValueAtTime(0.0, now);
          this.bgmFadeMultiplier = 1.0;
          this.bgmGain.gain.linearRampToValueAtTime(this.getEffectiveBgmGain(), now + fadeInMs / 1000);
        } else {
          this.bgmFadeMultiplier = 1.0;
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
      if (this.unlocked) {
        this.ambient.play().catch(() => {});
      }
    }

    stopAmbient() {
      this.ambientActive = false;
      this.ambient.pause();
    }

    playVoice(url) {
      this.stopVoice();
      if (!url || this.prefs.muted) return;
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
      if (!url || this.prefs.muted || !this.unlocked) return;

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
      if (this.resumeVoice && !this.prefs.muted) {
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

  // ==================== GAME STATE ====================
  const audio = new AudioEngine();
  let state = {
    playerName: 'Sam',
    playerPronouns: 'THEY_THEM',
    strangerName: 'Amara',
    strangerPronouns: 'SHE_HER',
    strangerNameKnown: false,
    stats: { trust: 40, attraction: 30, respect: 40, annoyance: 10, exchangedInstagram: false, rodeToLucena: false, strangerWalkedOut: false },
    momentum: 0,
    sceneId: 'S01',
    s08Variant: 'STANDARD',
    beats: [],
    cues: [],
    beatIndex: 0,
    pendingNextSceneId: null,
    showingChoices: false,
    autoMode: false,
    warmSmileVariant: 2,
    history: []
  };

  // Typewriter & timers
  let typingTimer = null;
  let typingFullText = '';
  let typingPos = 0;
  let isTyping = false;
  let autoTimer = null;
  let endingShowingResults = false;
  let deferredInstallPrompt = null;

  // ==================== DOM REFS ====================
  const $ = (id) => document.getElementById(id);
  const screenStart = $('screen-start');
  const screenEncounter = $('screen-encounter');
  const screenEnding = $('screen-ending');
  const curtain = $('screen-curtain');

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
    const sign = state.momentum > 0 ? '+' : '';
    badge.textContent = `Momentum: ${sign}${state.momentum} (${getMultiplier().toFixed(1)}x)`;
    badge.classList.remove('hud-momentum-warm', 'hud-momentum-cold');
    if (state.momentum >= 2) badge.classList.add('hud-momentum-warm');
    else if (state.momentum <= -2) badge.classList.add('hud-momentum-cold');
  }

  // ==================== SCREEN TRANSITIONS ====================
  function switchScreen(target, onReady, delay = 320) {
    if (curtain.classList.contains('visible')) return;
    curtain.classList.add('visible');
    setGameMenu(false);
    setTimeout(() => {
      [screenStart, screenEncounter, screenEnding].forEach((s) => s.classList.remove('screen-active'));
      target.classList.add('screen-active');
      if (onReady) onReady();
      requestAnimationFrame(() => curtain.classList.remove('visible'));
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : delay);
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

  function startNewEncounter(playerName, playerPronouns, strangerPronouns) {
    if (inputPaused()) return;
    audio.unlock();
    audio.playSfx(D.SFX.CLICK, 0.30);
    const setup = $('setup-panel');
    const stampTicket = !setup.classList.contains('hidden');
    if (stampTicket) {
      document.activeElement.blur();
      setup.classList.add('ticket-stamped');
    }
    state = {
      playerName,
      playerPronouns,
      strangerName: 'Amara',
      strangerPronouns,
      strangerNameKnown: false,
      stats: { trust: 40, attraction: 30, respect: 40, annoyance: 10, exchangedInstagram: false, rodeToLucena: false, strangerWalkedOut: false },
      momentum: 0,
      sceneId: 'S01',
      s08Variant: 'STANDARD',
      beats: [],
      cues: [],
      beatIndex: 0,
      pendingNextSceneId: null,
      showingChoices: false,
      autoMode: false,
      warmSmileVariant: 2,
      history: []
    };
    D.SCENES.S08 = D.buildStandardS08();
    $('btn-auto').setAttribute('aria-pressed', 'false');
    $('btn-auto').classList.remove('vn-inline-btn-active');

    showStageIllustration(null, true);
    switchScreen(screenEncounter, () => {
      audio.startAmbient();
      audio.switchBgm(D.BGM.WARM);
      updateMomentumHud();
      loadScene('S01');
      setup.classList.remove('ticket-stamped');
    }, stampTicket ? 480 : 320);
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
    if (stagedImages.size > 12) stagedImages.delete(stagedImages.keys().next().value);
    return asset;
  }

  function primeUpcomingCue(cue) {
    if (!cue) return;
    const urls = cue.cg ? [cue.cg] : [
      cue.showMale && (D.MALE_SPRITES[cue.maleMood] || D.MALE_SPRITES.neutral),
      cue.showFem && resolveFemSpriteUrl(cue.femMood, false)
    ];
    for (const url of urls.filter(Boolean)) prepareStageImage(url);
  }

  async function showSprite(id, url) {
    const sprite = $(id);
    sprite.dataset.requestedSrc = url;
    if (sprite.getAttribute('src') === url) return;
    const asset = prepareStageImage(url, 'high');
    const ready = asset.ready || await asset.decoded;
    if (!ready || sprite.dataset.requestedSrc !== url) return;
    sprite.src = url;
  }

  async function showStageIllustration(url, immediate) {
    if (!immediate && requestedCg === url) return;
    requestedCg = url;
    const request = ++cgRequest;
    const scene = $('cg-scene');
    const current = $('cg-main');
    const outgoing = $('cg-crossfade');
    const motion = !immediate && !matchMedia('(prefers-reduced-motion: reduce)').matches;

    scene.classList.toggle('instant', !motion);
    if (!url) {
      scene.classList.remove('visible');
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
    const { image } = asset;

    const dissolve = motion && scene.classList.contains('visible') && current.src !== image.src;
    outgoing.getAnimations().forEach(animation => animation.cancel());
    if (dissolve) {
      outgoing.dataset.framing = current.dataset.framing;
      outgoing.src = current.src;
      outgoing.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 65, easing: 'ease-out' });
    }
    current.dataset.framing = portraitFraming.get(url) || 'full';
    current.getAnimations().forEach(animation => animation.cancel());
    current.src = image.src;
    if (motion && current.dataset.framing === 'window') {
      current.animate([{ transform: 'scale(1.025) translateX(.5%)' }, { transform: 'scale(1.045) translateX(-.5%)' }],
        { duration: 3000, easing: 'ease-in-out', fill: 'both' });
    }
    $('cg-backdrop').src = image.src;
    scene.classList.add('visible');
  }

  function applyStageCue(cue, beat, restoring) {
    const rig = $('camera-rig');
    const bg = $('stage-bg');
    const spriteLayer = $('sprite-layer');
    const slotMale = $('slot-male');
    const slotFem = $('slot-fem');
    const slotConductor = $('slot-conductor');

    // A CG is already composed as a shot. Camera cues reframe the shared sprite set.
    if (!cue.cg) {
      rig.dataset.angle = (cue.angle || 'TWO_SEAT').toLowerCase();
      rig.classList.toggle('instant', restoring);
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

      // Speaker lighting focus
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
    // Visual & Audio FX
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
  function saveSnapshot() {
    state.history.push(JSON.parse(JSON.stringify({
      musicUrl: audio.currentBgmUrl,
      sceneId: state.sceneId,
      s08Variant: state.s08Variant,
      stats: state.stats,
      momentum: state.momentum,
      strangerNameKnown: state.strangerNameKnown,
      beats: state.beats,
      cues: state.cues,
      beatIndex: state.beatIndex,
      pendingNextSceneId: state.pendingNextSceneId,
      showingChoices: state.showingChoices,
      warmSmileVariant: state.warmSmileVariant
    })));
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
    state.pendingNextSceneId = null;
    state.showingChoices = false;
    $('choices-overlay').classList.add('hidden');

    // Scene-specific BGM transitions (matches EncounterView.java)
    if (sceneId === 'S03') audio.stopBgm(260);
    else if (sceneId === 'S05B' || sceneId === 'S06B' || ((sceneId === 'S07' || sceneId === 'S08') && state.momentum < 0)) {
      audio.switchBgm(D.BGM.COLD, 600);
    } else {
      audio.switchBgm(D.BGM.WARM, 600);
    }

    const scene = D.SCENES[sceneId];
    state.beats = scene.lines.map((line, i) => {
      if (sceneId === 'S05A' && i === 2) state.strangerNameKnown = true;
      const beat = parseLineToBeat(line);
      beat.voice = D.resolveSceneVoice(sceneId, i, state.s08Variant);
      return beat;
    });
    state.cues = scene.lines.map((_, i) => D.getSceneBeatCue(sceneId, i, state.momentum, state.s08Variant));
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
    if (typingTimer) { clearInterval(typingTimer); typingTimer = null; }
    if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
    isTyping = false;
  }

  function renderCurrentBeat(restoring = false) {
    clearTimers();
    const beat = state.beats[state.beatIndex];
    const cue = state.cues[state.beatIndex] || {};
    if (!beat) return;

    $('vn-reader').scrollTop = 0;
    $('btn-back').disabled = state.history.length === 0;
    applyStageCue(cue, beat, restoring);
    const nextCue = state.cues[state.beatIndex + 1];
    if (nextCue) {
      primeUpcomingCue(nextCue);
    } else {
      let nextScene = state.pendingNextSceneId || D.SCENES[state.sceneId].autoContinue;
      if (nextScene === 'S04_DONE') nextScene = state.momentum >= 0 ? 'S05A' : 'S05B';
      if (D.SCENES[nextScene]) primeUpcomingCue(D.getSceneBeatCue(nextScene, 0, state.momentum, state.s08Variant));
    }

    // Nameplate
    const nameplate = $('vn-nameplate');
    const speakerLabel = $('vn-speaker-label');
    nameplate.classList.remove('vn-nameplate-player', 'vn-nameplate-stranger', 'vn-nameplate-conductor');
    if (beat.role === 'narrator') {
      nameplate.classList.add('hidden');
    } else {
      nameplate.classList.remove('hidden');
      speakerLabel.textContent = beat.speaker;
      if (beat.role === 'player') nameplate.classList.add('vn-nameplate-player');
      else if (beat.role === 'stranger') nameplate.classList.add('vn-nameplate-stranger');
      else if (beat.role === 'conductor') nameplate.classList.add('vn-nameplate-conductor');
    }

    // Voiceover
    if (restoring) audio.stopVoice();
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

    if (restoring) {
      finishTyping();
      return;
    }
    typingTimer = setInterval(() => {
      if (document.hidden || inputPaused()) return;
      typingPos += 1;
      textEl.textContent = typingFullText.slice(0, typingPos);
      if (typingPos >= typingFullText.length) {
        finishTyping();
      }
    }, 18);
  }

  function finishTyping() {
    if (typingTimer) { clearInterval(typingTimer); typingTimer = null; }
    isTyping = false;
    $('vn-dialogue-text').textContent = typingFullText;
    $('vn-next-arrow').classList.remove('hidden');

    scheduleAuto();
  }

  function scheduleAuto() {
    clearTimeout(autoTimer);
    if (!state.autoMode || isTyping || state.showingChoices || document.hidden ||
        !screenEncounter.classList.contains('screen-active') || inputPaused()) return;
    const delay = Math.min(4200, Math.max(1400, 1100 + typingFullText.length * 20));
    autoTimer = setTimeout(advanceBeat, delay);
  }

  function inputPaused() {
    return curtain.classList.contains('visible') || !$('settings-modal').classList.contains('hidden') ||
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

  function showChoices(choices) {
    clearTimeout(autoTimer);
    audio.stopVoice();
    $('btn-back').disabled = false;
    state.showingChoices = true;
    $('vn-next-arrow').classList.add('hidden');
    const overlay = $('choices-overlay');
    const container = $('choices-container');
    container.innerHTML = '';

    // Shuffle choices each time so there is no fixed order pattern (matches EncounterView.java)
    const shuffled = [...choices];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    shuffled.forEach((choice) => {
      const unlocked = choice.alwaysUnlocked || state.momentum >= choice.minMomentum;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vn-choice-button';
      btn.disabled = !unlocked;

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
        btn.addEventListener('click', () => handleChoiceSelected(choice));
      }
      container.appendChild(btn);
    });

    overlay.classList.remove('hidden');
  }

  function handleChoiceSelected(choice) {
    if (!state.showingChoices || inputPaused()) return;
    audio.unlock();
    audio.playSfx(D.SFX.CLICK, 0.30);
    saveSnapshot();

    $('choices-overlay').classList.add('hidden');
    state.showingChoices = false;

    const preMomentum = state.momentum;
    applyChoiceEffect(choice);
    updateMomentumHud();

    const newBeats = [];
    const newCues = [];

    // Beat 0: Player speaks (if spoken)
    if (choice.spoken) {
      const rawText = formatScript(choice.text).replace(/^\[[^\]]+\]\s*/, '').replace(/^"|"$/g, '');
      const speakBeat = {
        speaker: state.playerName || 'You',
        role: 'player',
        text: rawText,
        voice: D.resolveChoiceSpeakVoice(state.sceneId, state.s08Variant, choice)
      };
      newBeats.push(speakBeat);
      newCues.push(D.getChoiceSpeakCue(choice, state.sceneId));
    }

    // Beat 1+: Stranger reaction split into narration & spoken beats
    const reactionRaw = state.momentum >= 0 ? choice.warm : choice.cold;
    const formattedReaction = formatScript(reactionRaw);
    const reactionBeats = splitReactionBeats(formattedReaction);
    const baseReactionCue = D.getChoiceReactionCue(choice, formattedReaction, preMomentum, state.sceneId);

    let spokenIdx = 0;
    let strangerSpoke = false;
    reactionBeats.forEach((rb, idx) => {
      let cue = idx === 0 ? { ...baseReactionCue } : { ...baseReactionCue, fx: null, playBrake: false, playHeadThud: false, playPhone: false };
      if (rb.role === 'stranger') {
        rb.voice = D.resolveChoiceReactionVoice(state.sceneId, state.s08Variant, choice, state.momentum, spokenIdx);
        spokenIdx += 1;
        strangerSpoke = true;
      } else if (strangerSpoke) {
        rb.keepVoice = true;
      }
      // Adjust flustered -> flustered_laugh when speaking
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

    if (newBeats.length === 0) {
      loadScene(choice.nextSceneId);
      return;
    }

    state.beats = newBeats;
    state.cues = newCues;
    state.beatIndex = 0;
    state.pendingNextSceneId = choice.nextSceneId;
    renderCurrentBeat();
  }

  function handleBack() {
    if (state.history.length === 0) return;
    audio.playSfx(D.SFX.CLICK, 0.25);
    clearTimers();
    const { musicUrl, ...snap } = state.history.pop();
    if (musicUrl) audio.switchBgm(musicUrl);
    else audio.stopBgm();
    Object.assign(state, snap);
    if (state.sceneId === 'S08') {
      if (state.s08Variant === 'BLOCKED') D.SCENES.S08 = D.buildBlockedS08();
      else if (state.s08Variant === 'LOVERS') D.SCENES.S08 = D.buildLoversS08();
      else D.SCENES.S08 = D.buildStandardS08();
    }
    updateMomentumHud();
    $('choices-overlay').classList.add('hidden');
    renderCurrentBeat(true);
    if (state.showingChoices) showChoices(D.SCENES[state.sceneId].choices);
  }

  // ==================== ENDING SCREEN ====================
  function showEndingScreen() {
    clearTimers();
    audio.stopVoice();
    audio.stopAmbient();

    const outcome = D.OUTCOMES.find((o) => o.matches(state.stats)) || D.OUTCOMES[D.OUTCOMES.length - 1];
    endingShowingResults = false;

    switchScreen(screenEnding, () => {
      audio.switchBgm(outcome.bgm, outcome.bgmFadeInMs || 500);
      if (outcome.chime) audio.playSfx(D.SFX.PHONE, 0.34);

      screenEnding.classList.remove('artwork-only');
      $('ending-cg').src = outcome.cg;
      const endingBlur = $('ending-bg-blur');
      if (endingBlur) endingBlur.src = outcome.cg;
      $('ending-badge').src = outcome.badge;
      $('ending-title').textContent = outcome.title.replace(/^\p{Extended_Pictographic}\uFE0F?\s+/u, '');
      $('ending-desc').textContent = outcome.description;

      // Tone wash
      const wash = $('ending-tone-overlay');
      if (outcome.chime) {
        wash.style.background = 'radial-gradient(circle at 50% 45%, rgba(255,214,174,0.26) 0%, rgba(255,168,138,0.12) 65%, transparent 100%)';
      } else if (outcome.coldTone) {
        wash.style.background = 'radial-gradient(circle at 50% 50%, rgba(74,98,146,0.18) 0%, rgba(24,34,62,0.32) 100%)';
      } else {
        wash.style.background = 'radial-gradient(circle at 50% 45%, rgba(248,206,168,0.16) 0%, rgba(18,12,26,0.12) 100%)';
      }

      // Stats rows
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

      // Start in Phase 1: Full-screen CG reveal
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

  // ==================== SETTINGS MODAL ====================
  function syncSettingsUI() {
    const p = audio.prefs;
    const map = [
      ['master', p.master],
      ['music', p.music],
      ['ambient', p.ambient],
      ['voice', p.voice],
      ['sfx', p.sfx]
    ];
    map.forEach(([key, val]) => {
      const pct = Math.round(val * 100);
      const slider = $(`slider-${key}`);
      const readout = $(`val-${key}`);
      if (slider) slider.value = String(pct);
      if (readout) readout.textContent = `${pct}%`;
    });
    const duckToggle = $('toggle-voice-ducking');
    if (duckToggle) duckToggle.checked = Boolean(p.voiceDucking);
    const muteToggle = $('toggle-mute-all');
    if (muteToggle) muteToggle.checked = Boolean(p.muted);
  }

  let settingsOpener;
  function openSettingsModal() {
    audio.unlock();
    audio.playSfx(D.SFX.CLICK, 0.30);
    settingsOpener = document.activeElement;
    clearTimeout(autoTimer);
    document.querySelector('.screen-active').inert = true;
    syncSettingsUI();
    $('settings-modal').classList.remove('hidden');
    $('btn-settings-close').focus();
  }

  function closeSettingsModal() {
    audio.playSfx(D.SFX.CLICK, 0.25);
    $('settings-modal').classList.add('hidden');
    document.querySelector('.screen-active').inert = false;
    settingsOpener?.focus();
    scheduleAuto();
  }

  // ==================== WIRE UP EVENTS ====================
  function init() {
    const board = $('destination-board');
    const destinations = [...board.querySelectorAll('button')];
    const selectDestination = selected => {
      destinations.forEach(button => button.classList.toggle('selected', button === selected));
    };
    destinations.forEach(button => {
      button.addEventListener('focus', () => selectDestination(button));
      button.addEventListener('pointerenter', () => selectDestination(button));
    });
    window.addEventListener('keydown', event => {
      if (!screenStart.classList.contains('screen-active') || inputPaused() || !board.offsetWidth) return;
      const focused = document.activeElement;
      if (focused !== document.body && !board.contains(focused)) return;
      if (event.code === 'ArrowUp' || event.code === 'ArrowDown') {
        event.preventDefault();
        const other = destinations.find(button => !button.classList.contains('selected'));
        (focused === document.body ? board.querySelector('.selected') : other).focus();
      } else if (event.code === 'Enter' && focused === document.body && !event.repeat) {
        board.querySelector('.selected').click();
      }
    });
    audio.syncButtons();
    syncSettingsUI();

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

    // First user gesture unlocks web audio on iOS/Android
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

    // Pause audio cleanly when switching apps or locking screen
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) audio.handleVisibilityHidden();
      else audio.handleVisibilityVisible();
      scheduleAuto();
    });
    window.addEventListener('pagehide', () => audio.handleVisibilityHidden());

    // Warm the opening sequence while players choose how to board.
    for (const illustration of [D.CG.BUS_STOP_WAIT, D.CG.BUS_STOP_WAIT1, D.CG.BOARDING, D.CG.ASK_SEAT]) {
      prepareStageImage(illustration);
    }

    // Start menu buttons
    $('btn-start-commute').addEventListener('click', () => {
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
      selectDestination($('btn-quick-start'));
      startNewEncounter('Sam', 'THEY_THEM', 'SHE_HER');
    });

    $('btn-setup-back').addEventListener('click', () => {
      audio.playSfx(D.SFX.CLICK, 0.25);
      $('setup-panel').classList.add('hidden');
      $('start-menu-panel').classList.remove('hidden');
      $('btn-start-commute').focus();
    });

    const nameInput = $('input-player-name');
    const nameError = $('setup-error');
    const showNameError = error => {
      nameError.textContent = error || '';
      nameError.classList.toggle('hidden', !error);
      nameInput.setAttribute('aria-invalid', String(Boolean(error)));
    };
    $('setup-panel').addEventListener('submit', event => {
      event.preventDefault();
      const name = nameInput.value.trim().normalize('NFC');
      const error = validateName(name);
      showNameError(error);
      if (error) {
        nameInput.focus();
        return;
      }
      startNewEncounter(name, $('select-player-pronouns').value, $('select-stranger-pronouns').value);
    });

    nameInput.addEventListener('input', () => {
      const name = nameInput.value.trim().normalize('NFC');
      showNameError(name ? validateName(name) : null);
      updateSetupPreview();
    });
    $('select-player-pronouns').addEventListener('change', updateSetupPreview);
    $('select-stranger-pronouns').addEventListener('change', updateSetupPreview);

    // Encounter tap/click to advance
    $('stage-layer').addEventListener('click', () => advanceBeat());
    $('vn-dialogue-box').addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      advanceBeat();
    });

    $('btn-game-menu').addEventListener('click', () => setGameMenu($('game-menu').classList.contains('hidden')));
    document.addEventListener('click', (event) => {
      if (!$('game-menu').classList.contains('hidden') && !event.target.closest('#game-menu, #btn-game-menu, #settings-modal')) {
        event.stopPropagation();
        setGameMenu(false);
      }
    }, true);
    $('btn-back').addEventListener('click', handleBack);
    $('btn-auto').addEventListener('click', () => {
      state.autoMode = !state.autoMode;
      $('btn-auto').classList.toggle('vn-inline-btn-active', state.autoMode);
      $('btn-auto').setAttribute('aria-pressed', String(state.autoMode));
      scheduleAuto();
    });
    $('btn-music').addEventListener('click', () => audio.toggleMusic());
    $('btn-home').addEventListener('click', () => {
      clearTimers();
      audio.stopVoice();
      audio.stopAmbient();
      audio.switchBgm(D.BGM.MENU);
      switchScreen(screenStart, () => {
        $('setup-panel').classList.add('hidden');
        $('start-menu-panel').classList.remove('hidden');
        selectDestination($('btn-start-commute'));
      });
    });

    // Sound mute buttons & Settings modal triggers
    $('btn-vn-mute').addEventListener('click', () => {
      audio.unlock();
      audio.toggleMute();
      syncSettingsUI();
    });

    ['btn-start-settings', 'btn-vn-settings', 'btn-ending-settings'].forEach((id) => {
      const btn = $(id);
      if (btn) btn.addEventListener('click', openSettingsModal);
    });

    $('btn-settings-close').addEventListener('click', closeSettingsModal);
    $('btn-settings-done').addEventListener('click', closeSettingsModal);
    $('settings-backdrop').addEventListener('click', closeSettingsModal);

    ['master', 'music', 'ambient', 'voice', 'sfx'].forEach((channel) => {
      const slider = $(`slider-${channel}`);
      if (!slider) return;
      slider.addEventListener('input', (e) => {
        audio.unlock();
        const pct = Number(e.target.value);
        audio.setChannelVolume(channel, pct / 100);
        const readout = $(`val-${channel}`);
        if (readout) readout.textContent = `${pct}%`;
      });
    });

    $('toggle-voice-ducking').addEventListener('change', (e) => {
      audio.unlock();
      audio.setVoiceDucking(e.target.checked);
    });

    $('toggle-mute-all').addEventListener('change', (e) => {
      audio.unlock();
      audio.setMuted(e.target.checked);
    });

    $('btn-settings-reset').addEventListener('click', () => {
      audio.unlock();
      audio.resetPrefs();
      syncSettingsUI();
      audio.playSfx(D.SFX.CLICK, 0.30);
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
    $('btn-ride-again').addEventListener('click', () => {
      audio.playSfx(D.SFX.CLICK, 0.30);
      audio.switchBgm(D.BGM.MENU, 500);
      switchScreen(screenStart, () => {
        $('setup-panel').classList.add('hidden');
        $('start-menu-panel').classList.remove('hidden');
        selectDestination($('btn-start-commute'));
      });
    });

    // Keyboard advance (Space / Enter), Escape to close Settings, & Momentum HUD toggle (M)
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && !$('settings-modal').classList.contains('hidden')) {
        e.preventDefault();
        closeSettingsModal();
        return;
      }
      if (!$('settings-modal').classList.contains('hidden')) return;
      if (e.code === 'Escape' && !$('game-menu').classList.contains('hidden')) {
        setGameMenu(false);
        $('btn-game-menu').focus();
        return;
      }
      if (inputPaused() || e.repeat || e.target.closest('input,select,button')) return;
      if (e.code === 'KeyM' && screenEncounter.classList.contains('screen-active')) {
        e.preventDefault();
        $('hud-momentum').classList.toggle('hidden');
        return;
      }
      if (e.code === 'Space' || e.code === 'Enter') {
        if (screenEncounter.classList.contains('screen-active') && !state.showingChoices) {
          e.preventDefault();
          advanceBeat();
        } else if (screenEnding.classList.contains('screen-active') && !endingShowingResults) {
          e.preventDefault();
          setEndingResultsVisible(true);
        }
      }
    });

    // PWA install prompt & Service Worker
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      $('btn-install-pwa').classList.remove('hidden');
    });

    $('btn-install-pwa').addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      const prompt = deferredInstallPrompt;
      deferredInstallPrompt = null;
      try {
        await prompt.prompt();
        await prompt.userChoice;
      } catch (error) {
        console.warn('Install prompt could not open:', error);
      } finally {
        $('btn-install-pwa').classList.add('hidden');
        if (!$('settings-modal').classList.contains('hidden')) $('btn-settings-done').focus();
      }
    });

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }

  init();
})();
