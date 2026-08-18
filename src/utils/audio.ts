class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled: boolean = true;
  private bgmEnabled: boolean = true;
  private volume: number = 0.6;
  private bgmVolume: number = 0.35;
  private pentatonicFrequencies = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25];
  private lastSoundTime: Map<string, number> = new Map();
  
  // Background Music Loop state
  private bgmIntervalId: any = null;
  private bgmGainNode: GainNode | null = null;
  private bgmStep: number = 0;
  private isBgmPlaying: boolean = false;

  constructor() {
    // Lazy init on first user interaction
  }

  private initCtx(): AudioContext | null {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) {
      this.stopBgm();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } else if (this.bgmEnabled) {
      this.startBgm();
    }
  }

  public setBgmEnabled(enabled: boolean) {
    this.bgmEnabled = enabled;
    if (enabled && this.enabled) {
      this.startBgm();
    } else {
      this.stopBgm();
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.bgmGainNode && this.ctx) {
      this.bgmGainNode.gain.setValueAtTime(this.bgmVolume * this.volume, this.ctx.currentTime);
    }
  }

  public setBgmVolume(vol: number) {
    this.bgmVolume = Math.max(0, Math.min(1, vol));
    if (this.bgmGainNode && this.ctx) {
      this.bgmGainNode.gain.setValueAtTime(this.bgmVolume * this.volume, this.ctx.currentTime);
    }
  }

  public getEnabled() {
    return this.enabled;
  }

  public getBgmEnabled() {
    return this.bgmEnabled;
  }

  public getVolume() {
    return this.volume;
  }

  // Rate limiter for high frequency collisions
  private canPlay(key: string, minIntervalMs: number = 40): boolean {
    const now = performance.now();
    const last = this.lastSoundTime.get(key) || 0;
    if (now - last > minIntervalMs) {
      this.lastSoundTime.set(key, now);
      return true;
    }
    return false;
  }

  /**
   * Starts procedural energetic race broadcast background music
   */
  public startBgm() {
    if (!this.enabled || !this.bgmEnabled || this.isBgmPlaying) return;
    const ctx = this.initCtx();
    if (!ctx) return;

    this.isBgmPlaying = true;
    this.bgmStep = 0;

    // Master BGM gain node
    if (!this.bgmGainNode) {
      this.bgmGainNode = ctx.createGain();
      this.bgmGainNode.connect(ctx.destination);
    }
    this.bgmGainNode.gain.setValueAtTime(this.bgmVolume * this.volume * 0.7, ctx.currentTime);

    // Upbeat electronic chords and rhythm progression
    // Key: C Pentatonic / A Minor with upbeat syncopated bass
    const bassline = [130.81, 130.81, 164.81, 174.61, 196.00, 196.00, 220.00, 196.00]; // C3, C3, E3, F3, G3, G3, A3, G3
    const leadNotes = [523.25, 659.25, 783.99, 659.25, 880.00, 783.99, 659.25, 587.33]; // C5, E5, G5, E5, A5, G5, E5, D5
    const padChords = [
      [261.63, 329.63, 392.00], // C Maj
      [220.00, 261.63, 329.63], // A Min
      [174.61, 220.00, 261.63], // F Maj
      [196.00, 246.94, 293.66], // G Maj
    ];

    const stepDuration = 220; // 136 BPM sixteenths/eighths groove

    const playBgmTick = () => {
      if (!this.isBgmPlaying || !this.ctx || !this.bgmGainNode) return;
      const now = this.ctx.currentTime;
      const step = this.bgmStep;
      this.bgmStep = (this.bgmStep + 1) % 32;

      // 1. Bass Pulse on every 2nd step
      if (step % 2 === 0) {
        const bassOsc = this.ctx.createOscillator();
        const bassGain = this.ctx.createGain();
        const bassFreq = bassline[(step / 2) % bassline.length];

        bassOsc.type = 'sawtooth';
        bassOsc.frequency.setValueAtTime(bassFreq, now);

        // Low-pass filter for smooth warm bass
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(320, now);

        bassGain.gain.setValueAtTime(0.22, now);
        bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

        bassOsc.connect(filter);
        filter.connect(bassGain);
        bassGain.connect(this.bgmGainNode);

        bassOsc.start(now);
        bassOsc.stop(now + 0.2);
      }

      // 2. High Arpeggio melody note
      if (step % 2 === 1 || step % 4 === 0) {
        const leadOsc = this.ctx.createOscillator();
        const leadGain = this.ctx.createGain();
        const leadFreq = leadNotes[step % leadNotes.length];

        leadOsc.type = 'triangle';
        leadOsc.frequency.setValueAtTime(leadFreq, now);

        leadGain.gain.setValueAtTime(0.12, now);
        leadGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

        leadOsc.connect(leadGain);
        leadGain.connect(this.bgmGainNode);

        leadOsc.start(now);
        leadOsc.stop(now + 0.18);
      }

      // 3. Hi-Hat Rhythmic Click (Noise Burst)
      if (step % 2 === 0 || step % 4 === 3) {
        const bufferSize = this.ctx.sampleRate * 0.03;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const noiseFilter = this.ctx.createBiquadFilter();
        noiseFilter.type = 'highpass';
        noiseFilter.frequency.setValueAtTime(7000, now);

        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(step % 4 === 2 ? 0.08 : 0.04, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

        noise.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(this.bgmGainNode);

        noise.start(now);
      }

      // 4. Soft atmospheric synth chord pad every 8 steps
      if (step % 8 === 0) {
        const chordIdx = Math.floor(step / 8) % padChords.length;
        const chord = padChords[chordIdx];

        chord.forEach((freq) => {
          if (!this.ctx || !this.bgmGainNode) return;
          const padOsc = this.ctx.createOscillator();
          const padGain = this.ctx.createGain();

          padOsc.type = 'sine';
          padOsc.frequency.setValueAtTime(freq, now);

          padGain.gain.setValueAtTime(0.045, now);
          padGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

          padOsc.connect(padGain);
          padGain.connect(this.bgmGainNode);

          padOsc.start(now);
          padOsc.stop(now + 1.25);
        });
      }
    };

    if (this.bgmIntervalId) clearInterval(this.bgmIntervalId);
    this.bgmIntervalId = setInterval(playBgmTick, stepDuration);
  }

  /**
   * Stops background music
   */
  public stopBgm() {
    this.isBgmPlaying = false;
    if (this.bgmIntervalId) {
      clearInterval(this.bgmIntervalId);
      this.bgmIntervalId = null;
    }
  }

  /**
   * Realistic Audience Clapping and Cheering Crowd Noise
   */
  public playApplauseClapping(durationSeconds: number = 3.0) {
    if (!this.enabled) return;
    const ctx = this.initCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const sampleRate = ctx.sampleRate;
    const numClaps = Math.floor(durationSeconds * 18);

    // Synthesize randomized clapping pulses simulating hundreds of spectators
    for (let c = 0; c < numClaps; c++) {
      const clapStart = now + (c / 18) + (Math.random() - 0.5) * 0.04;
      const clapDuration = 0.035 + Math.random() * 0.025;
      const bufferSize = Math.floor(sampleRate * clapDuration);
      
      const buffer = ctx.createBuffer(1, bufferSize, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        // Filtered burst noise
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleRate * 0.008));
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(1200 + Math.random() * 800, clapStart);
      bandpass.Q.setValueAtTime(2.5, clapStart);

      const gain = ctx.createGain();
      const intensity = 0.16 * this.volume * (0.8 + Math.random() * 0.4);
      gain.gain.setValueAtTime(intensity, clapStart);
      gain.gain.exponentialRampToValueAtTime(0.001, clapStart + clapDuration);

      noise.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(ctx.destination);

      noise.start(clapStart);
    }

    // Cheering crowd tone swell in background
    const cheerTones = [440, 554, 659, 880];
    cheerTones.forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq + (Math.random() - 0.5) * 20, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.06 * this.volume, now + 0.3);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durationSeconds);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + durationSeconds + 0.1);
    });
  }

  /**
   * High-quality Speech Synthesis announcement for Round Winner & Champion
   */
  public announceWinner(countryName: string, levelNumber: number, isChampion: boolean = false) {
    if (!this.enabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    try {
      window.speechSynthesis.cancel();

      const phrases = isChampion
        ? [
            `Champion of the world! Congratulations to ${countryName}!`,
            `Grand Tournament Champion is ${countryName}! Outstanding victory!`,
            `${countryName} wins the World Championship! Last standing nation!`,
          ]
        : [
            `Winner is ${countryName}! First across the post!`,
            `${countryName} wins round ${levelNumber}!`,
            `First place goes to ${countryName}! Congratulations ${countryName}!`,
          ];

      const text = phrases[Math.floor(Math.random() * phrases.length)];
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.02;
      utterance.pitch = 1.08;
      utterance.volume = Math.min(1.0, this.volume * 1.3);

      // Select natural English voice if available
      const voices = window.speechSynthesis.getVoices();
      const englishVoice = voices.find(
        (v) => (v.lang.startsWith('en') && (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha') || v.name.includes('Daniel') || v.default))
      ) || voices.find((v) => v.lang.startsWith('en'));

      if (englishVoice) {
        utterance.voice = englishVoice;
      }

      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn('Speech synthesis unavailable:', e);
    }
  }

  /**
   * Bumper bounce chime with random pentatonic pitch
   */
  public playBumperBounce(intensity: number = 1.0) {
    if (!this.enabled || !this.canPlay('bumper', 35)) return;
    const ctx = this.initCtx();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;

    const freqIndex = Math.floor(Math.random() * this.pentatonicFrequencies.length);
    const freq = this.pentatonicFrequencies[freqIndex];

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * (1 + (intensity - 1) * 0.2), now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.5, now + 0.18);

    const targetGain = Math.min(0.35, 0.15 * this.volume * intensity);
    gain.gain.setValueAtTime(targetGain, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.2);
  }

  /**
   * Ball-to-ball marble collision "clack"
   */
  public playMarbleClack(speed: number = 1.0) {
    if (!this.enabled || !this.canPlay('clack', 25)) return;
    const ctx = this.initCtx();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;

    osc.type = 'sine';
    const pitch = 800 + Math.random() * 400;
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(100, now + 0.04);

    const targetGain = Math.min(0.2, 0.08 * this.volume * Math.min(speed, 2));
    gain.gain.setValueAtTime(targetGain, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.045);
  }

  /**
   * Heavy hammer or moving obstacle impact
   */
  public playHeavyThud() {
    if (!this.enabled || !this.canPlay('thud', 60)) return;
    const ctx = this.initCtx();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.25);

    gain.gain.setValueAtTime(0.25 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.26);
  }

  /**
   * Qualifying / portal entry whoosh chime
   */
  public playQualifyChime() {
    if (!this.enabled || !this.canPlay('qualify', 50)) return;
    const ctx = this.initCtx();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.15);

    gain.gain.setValueAtTime(0.18 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.16);
  }

  /**
   * Elimination pop / sizzle sound
   */
  public playEliminationSound() {
    if (!this.enabled || !this.canPlay('elimination', 40)) return;
    const ctx = this.initCtx();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(350, now);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.2);

    gain.gain.setValueAtTime(0.12 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.22);
  }

  /**
   * Level Complete Fanfare + Clapping + Announcement
   */
  public playLevelCompleteFanfare(winnerName?: string, levelNumber?: number) {
    if (!this.enabled) return;
    const ctx = this.initCtx();
    if (!ctx) return;

    // 1. Play Clapping & Cheering Crowd
    this.playApplauseClapping(3.5);

    // 2. Play Brass Chime Fanfare
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + idx * 0.09;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.22 * this.volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + 0.36);
    });

    // 3. Voice Announcement
    if (winnerName && levelNumber !== undefined) {
      setTimeout(() => {
        this.announceWinner(winnerName, levelNumber, false);
      }, 400);
    }
  }

  /**
   * World Champion Victory Anthem + Cheering + Grand Announcement
   */
  public playChampionVictoryAnthem(championName?: string) {
    if (!this.enabled) return;
    const ctx = this.initCtx();
    if (!ctx) return;

    // 1. Long Stadium Clapping & Cheering
    this.playApplauseClapping(5.5);

    // 2. Triumphant orchestral brass chords
    const chord1 = [523.25, 659.25, 783.99]; // C Major
    const chord2 = [587.33, 739.99, 880.00]; // D Major
    const chord3 = [659.25, 830.61, 987.77]; // E Major
    const chord4 = [1046.50, 1318.51, 1567.98]; // High C Octave

    const playChord = (chord: number[], startTime: number, duration: number) => {
      chord.forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.2 * this.volume, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + duration + 0.05);
      });
    };

    const now = ctx.currentTime;
    playChord(chord1, now, 0.35);
    playChord(chord2, now + 0.35, 0.35);
    playChord(chord3, now + 0.7, 0.45);
    playChord(chord4, now + 1.15, 1.6);

    // 3. Voice Announcement
    if (championName) {
      setTimeout(() => {
        this.announceWinner(championName, 1, true);
      }, 500);
    }
  }

  public playMilestoneChime() {
    if (!this.enabled) return;
    const ctx = this.initCtx();
    if (!ctx) return;

    const notes = [440, 554.37, 659.25, 880]; // A4, C#5, E5, A5
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + idx * 0.12;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.22 * this.volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + 0.46);
    });
  }
}

export const soundManager = new SoundEngine();
