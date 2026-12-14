import { resolveChimeraById } from '../data/chimeraCatalog';
import { AttackAnimStyle, ElementType } from '../types/game';
import type { DeathMaterialKind } from './spriteCompositor';

export type GameSoundSection =
  | 'title'
  | 'hub'
  | 'battle'
  | 'lab'
  | 'summon'
  | 'skills'
  | 'barracks'
  | 'heroes'
  | 'guild'
  | 'store'
  | 'mine'
  | 'admin'
  | 'online_pvp';

export type MusicMood = 'title' | 'explore' | 'lab' | 'battle';

// Full Chromatic Battle & Action Pitch Table (E1..C6)
const N = {
  E1: 41.2,
  F1: 43.65,
  Fs1: 46.25,
  G1: 49.0,
  Ab1: 51.91,
  A1: 55.0,
  Bb1: 58.27,
  B1: 61.74,
  C2: 65.41,
  Cs2: 69.3,
  D2: 73.42,
  Eb2: 77.78,
  E2: 82.41,
  F2: 87.31,
  Fs2: 92.5,
  G2: 98.0,
  Ab2: 103.83,
  A2: 110.0,
  Bb2: 116.54,
  B2: 123.47,
  C3: 130.81,
  Cs3: 138.59,
  D3: 146.83,
  Eb3: 155.56,
  E3: 164.81,
  F3: 174.61,
  Fs3: 185.0,
  G3: 196.0,
  Ab3: 207.65,
  A3: 220.0,
  Bb3: 233.08,
  B3: 246.94,
  C4: 261.63,
  Cs4: 277.18,
  D4: 293.66,
  Eb4: 311.13,
  E4: 329.63,
  F4: 349.23,
  Fs4: 369.99,
  G4: 392.0,
  Ab4: 415.3,
  A4: 440.0,
  Bb4: 466.16,
  B4: 493.88,
  C5: 523.25,
  Cs5: 554.37,
  D5: 587.33,
  Eb5: 622.25,
  E5: 659.25,
  F5: 698.46,
  Fs5: 739.99,
  G5: 783.99,
  Ab5: 830.61,
  A5: 880.0,
  Bb5: 932.33,
  B5: 987.77,
  C6: 1046.5,
};

interface ToneOptions {
  freq: number;
  endFreq?: number;
  duration: number;
  type?: OscillatorType;
  gainVal?: number;
  delay?: number;
  attack?: number;
  lowpassFreq?: number;
  highpassFreq?: number;
  pan?: number;
  wet?: number;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxDryGain: GainNode | null = null;
  private sfxWetGain: GainNode | null = null;
  private musicDryGain: GainNode | null = null;
  private musicDriveGain: GainNode | null = null;
  private musicWetGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  public enabled = true;
  public musicEnabled = true;

  private musicMood: MusicMood = 'title';
  private musicTimer: number | null = null;
  private nextStepTime = 0;
  private currentStep = 0;
  private isMusicPlaying = false;
  private lastCombatSfxAt = 0;
  private lastSkillSfxAt = 0;
  private lastShardAt = 0;

  private createSaturationCurve(amount = 8): Float32Array<ArrayBuffer> {
    const samples = 1024;
    const buffer = new ArrayBuffer(samples * 4);
    const curve = new Float32Array(buffer);
    const deg = Math.PI / 180;
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  /**
   * Generates a dark stone Citadel Hall impulse response for warm stereo ambiance
   * without muddy low-end buildup or ringing metallic resonance.
   */
  private createHallImpulse(ctx: AudioContext, durationSec = 1.38): AudioBuffer {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * durationSec);
    const impulse = ctx.createBuffer(2, length, rate);
    const left = impulse.getChannelData(0);
    const right = impulse.getChannelData(1);

    let lpL = 0;
    let lpR = 0;
    const earlyTaps = [0.013, 0.027, 0.044, 0.068].map((s) => Math.floor(s * rate));

    for (let i = 0; i < length; i++) {
      const t = i / length;
      // Fast initial drop followed by smooth exponential stone-vault tail
      const env = Math.pow(1 - t, 2.75) * (0.68 + 0.32 * Math.exp(-t * 8));
      const rawL = Math.random() * 2 - 1;
      const rawR = Math.random() * 2 - 1;
      // Gentle one-pole lowpass so hall tail stays warm & velvety
      lpL = lpL * 0.72 + rawL * 0.28;
      lpR = lpR * 0.72 + rawR * 0.28;

      left[i] = lpL * env * 0.65;
      right[i] = lpR * env * 0.65;
    }

    earlyTaps.forEach((idx, n) => {
      if (idx < length) {
        const tapAmp = 0.22 / (n + 1);
        left[idx] += (n % 2 === 0 ? 1 : 0.75) * tapAmp;
        right[idx] += (n % 2 === 1 ? 1 : 0.75) * tapAmp;
      }
    });

    return impulse;
  }

  private ensureCtx(): AudioContext | null {
    if ((!this.enabled && !this.musicEnabled) || typeof window === 'undefined') {
      return null;
    }
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const now = ctx.currentTime;

        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-15, now);
        compressor.knee.setValueAtTime(18, now);
        compressor.ratio.setValueAtTime(4.2, now);
        compressor.attack.setValueAtTime(0.005, now);
        compressor.release.setValueAtTime(0.18, now);

        // Warm Citadel EQ tilt: bolster deep drums/cellos, softly tame harsh digital highs
        const lowWarm = ctx.createBiquadFilter();
        lowWarm.type = 'lowshelf';
        lowWarm.frequency.setValueAtTime(115, now);
        lowWarm.gain.setValueAtTime(2.6, now);

        const highTame = ctx.createBiquadFilter();
        highTame.type = 'highshelf';
        highTame.frequency.setValueAtTime(5000, now);
        highTame.gain.setValueAtTime(-3.2, now);

        const shaper = ctx.createWaveShaper();
        shaper.curve = this.createSaturationCurve(8);
        shaper.oversample = '2x';

        const reverb = ctx.createConvolver();
        reverb.buffer = this.createHallImpulse(ctx, 1.38);

        const reverbReturnFilter = ctx.createBiquadFilter();
        reverbReturnFilter.type = 'lowpass';
        reverbReturnFilter.frequency.setValueAtTime(3100, now);

        const master = ctx.createGain();
        master.gain.setValueAtTime(0.92, now);

        const sfxDry = ctx.createGain();
        sfxDry.gain.setValueAtTime(this.enabled ? 0.94 : 0.0001, now);

        const sfxWet = ctx.createGain();
        sfxWet.gain.setValueAtTime(this.enabled ? 0.18 : 0.0001, now);

        const musicDry = ctx.createGain();
        musicDry.gain.setValueAtTime(this.musicEnabled ? 0.48 : 0.0001, now);

        const musicWet = ctx.createGain();
        musicWet.gain.setValueAtTime(this.musicEnabled ? 0.18 : 0.0001, now);

        // High-gain Amp / Guitar / Phonk Overdrive Bus -> Cabinet Filter -> musicDry
        const musicDrive = ctx.createGain();
        musicDrive.gain.setValueAtTime(1.0, now);
        const driveShaper = ctx.createWaveShaper();
        driveShaper.curve = this.createSaturationCurve(38);
        driveShaper.oversample = '2x';
        const ampCabinet = ctx.createBiquadFilter();
        ampCabinet.type = 'lowpass';
        ampCabinet.frequency.setValueAtTime(2850, now);
        ampCabinet.Q.setValueAtTime(1.05, now);

        musicDrive.connect(driveShaper);
        driveShaper.connect(ampCabinet);
        ampCabinet.connect(musicDry);

        // Dry SFX through warm analog tape curve -> compressor
        sfxDry.connect(shaper);
        shaper.connect(compressor);

        // Dry Music directly to compressor for punchy modern clarity
        musicDry.connect(compressor);

        // Shared Hall Reverb bus
        sfxWet.connect(reverb);
        musicWet.connect(reverb);
        reverb.connect(reverbReturnFilter);
        reverbReturnFilter.connect(compressor);

        // Master Chain
        compressor.connect(lowWarm);
        lowWarm.connect(highTame);
        highTame.connect(master);
        master.connect(ctx.destination);

        this.ctx = ctx;
        this.masterGain = master;
        this.sfxDryGain = sfxDry;
        this.sfxWetGain = sfxWet;
        this.musicDryGain = musicDry;
        this.musicDriveGain = musicDrive;
        this.musicWetGain = musicWet;
        this.reverbNode = reverb;
      }
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && this.musicEnabled && !this.isMusicPlaying) {
      this.startMusicLoop();
    }
    return this.ctx;
  }

  public syncAudioPreferences(soundOn: boolean, musicOn: boolean) {
    this.enabled = soundOn;
    this.musicEnabled = musicOn;

    if (
      this.ctx &&
      this.masterGain &&
      this.sfxDryGain &&
      this.sfxWetGain &&
      this.musicDryGain &&
      this.musicWetGain
    ) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(soundOn || musicOn ? 0.92 : 0.0001, now, 0.05);
      this.sfxDryGain.gain.setTargetAtTime(soundOn ? 0.94 : 0.0001, now, 0.04);
      this.sfxWetGain.gain.setTargetAtTime(soundOn ? 0.18 : 0.0001, now, 0.04);
      this.musicDryGain.gain.setTargetAtTime(musicOn ? 0.48 : 0.0001, now, 0.09);
      this.musicWetGain.gain.setTargetAtTime(musicOn ? 0.18 : 0.0001, now, 0.09);
    }

    if (!musicOn) {
      this.stopMusicLoop();
    } else if (this.ctx && !this.isMusicPlaying) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.startMusicLoop();
    }
  }

  public setMusicMood(mood: MusicMood) {
    if (this.musicMood === mood) return;
    this.musicMood = mood;
    this.currentStep = 0;
  }

  public unlockAndStartMusic() {
    this.ensureCtx();
  }

  private stopMusicLoop() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.isMusicPlaying = false;
  }

  private startMusicLoop() {
    if (this.isMusicPlaying || !this.musicEnabled || !this.ctx) {
      return;
    }
    this.isMusicPlaying = true;
    this.nextStepTime = this.ctx.currentTime + 0.08;
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicEnabled || this.ctx.state !== 'running') {
        return;
      }
      const lookahead = 0.25;
      while (this.nextStepTime < this.ctx.currentTime + lookahead) {
        this.scheduleMusicStep(this.currentStep, this.nextStepTime);
        const stepDuration = this.getStepDurationSec();
        this.nextStepTime += stepDuration;
        this.currentStep = (this.currentStep + 1) % 128;
      }
    }, 45);
  }

  private getStepDurationSec(): number {
    if (this.musicMood === 'battle') return 60 / 146 / 4; // 146 BPM Industrial Metal / Action Boss
    if (this.musicMood === 'lab') return 60 / 98 / 4; // 98 BPM Heavy Dark Arcane Trap
    if (this.musicMood === 'title') return 60 / 126 / 4; // 126 BPM Dark Drift Phonk / Action Trailer
    return 60 / 122 / 4; // 122 BPM Driving Dark Synthwave Outrun
  }

  private connectToBus(
    node: AudioNode,
    bus: 'sfx' | 'music' | 'music_drive',
    pan = 0,
    wetAmount = 0.35
  ) {
    if (!this.ctx) return;
    const dryDest =
      bus === 'sfx'
        ? this.sfxDryGain
        : bus === 'music_drive'
        ? this.musicDriveGain || this.musicDryGain
        : this.musicDryGain;
    const wetDest = bus === 'sfx' ? this.sfxWetGain : this.musicWetGain;
    if (!dryDest) return;

    let outNode: AudioNode = node;
    if (pan !== 0 && typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, pan)), this.ctx.currentTime);
      node.connect(panner);
      outNode = panner;
    }

    outNode.connect(dryDest);
    if (wetDest && this.reverbNode && wetAmount > 0.01) {
      const send = this.ctx.createGain();
      send.gain.setValueAtTime(wetAmount, this.ctx.currentTime);
      outNode.connect(send);
      send.connect(wetDest);
    }
  }

  // === EXPRESSIVE ACOUSTIC & FANTASY SYNTH INSTRUMENTS (USED IN BOTH MUSIC & SFX) ===

  /** Warm Persian Oud / Santur plucked string with dual detuned oscillators + pluck transient */
  private playPluck(opts: {
    bus: 'sfx' | 'music';
    time: number;
    freq: number;
    duration: number;
    gainVal: number;
    brightness?: number;
    pan?: number;
    wet?: number;
    detuneCents?: number;
  }) {
    if (!this.ctx || (opts.bus === 'sfx' && !this.enabled)) return;
    const {
      bus,
      time,
      freq,
      duration,
      gainVal,
      brightness = 2200,
      pan = 0,
      wet = 0.45,
      detuneCents = 7,
    } = opts;

    const oscA = this.ctx.createOscillator();
    const oscB = this.ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscB.type = 'triangle';
    oscA.frequency.setValueAtTime(freq, time);
    oscB.frequency.setValueAtTime(freq, time);
    oscA.detune.setValueAtTime(-detuneCents, time);
    oscB.detune.setValueAtTime(detuneCents, time);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(1.4, time);
    filter.frequency.setValueAtTime(Math.min(6000, freq * 5.5 + brightness), time);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(220, freq * 1.45),
      time + Math.min(duration, 0.38)
    );

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gainVal, time + 0.005);
    env.gain.exponentialRampToValueAtTime(gainVal * 0.42, time + duration * 0.3);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(env);
    this.connectToBus(env, bus, pan, wet);

    oscA.start(time);
    oscB.start(time);
    oscA.stop(time + duration + 0.04);
    oscB.stop(time + duration + 0.04);
  }

  /** Rich bowed dark-fantasy ensemble pad chord/voice */
  private playBowedVoice(opts: {
    bus: 'sfx' | 'music';
    time: number;
    freq: number;
    duration: number;
    gainVal: number;
    attack?: number;
    filterFreq?: number;
    pan?: number;
    wet?: number;
  }) {
    if (!this.ctx || (opts.bus === 'sfx' && !this.enabled)) return;
    const {
      bus,
      time,
      freq,
      duration,
      gainVal,
      attack = 0.22,
      filterFreq = 1250,
      pan = 0,
      wet = 0.55,
    } = opts;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq, time);
    osc1.detune.setValueAtTime(-9, time);
    osc2.detune.setValueAtTime(9, time);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(0.8, time);
    filter.frequency.setValueAtTime(filterFreq * 0.72, time);
    filter.frequency.linearRampToValueAtTime(filterFreq, time + Math.min(duration * 0.45, 0.55));

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gainVal, time + attack);
    env.gain.setValueAtTime(gainVal * 0.88, time + Math.max(attack, duration * 0.68));
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(env);
    this.connectToBus(env, bus, pan, wet);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + duration + 0.05);
    osc2.stop(time + duration + 0.05);
  }

  /** Deep Citadel War Horn / Karna Brass Swell */
  private playWarHorn(opts: {
    bus: 'sfx' | 'music';
    time: number;
    freq: number;
    endFreq?: number;
    duration: number;
    gainVal: number;
    pan?: number;
  }) {
    if (!this.ctx || (opts.bus === 'sfx' && !this.enabled)) return;
    const { bus, time, freq, endFreq = freq, duration, gainVal, pan = 0 } = opts;

    const oscA = this.ctx.createOscillator();
    const oscB = this.ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscB.type = 'triangle';
    oscA.frequency.setValueAtTime(freq * 0.94, time);
    oscA.frequency.exponentialRampToValueAtTime(freq, time + 0.08);
    if (endFreq !== freq) {
      oscA.frequency.exponentialRampToValueAtTime(endFreq, time + duration);
    }
    oscB.frequency.setValueAtTime(freq * 0.5, time);
    if (endFreq !== freq) {
      oscB.frequency.exponentialRampToValueAtTime(endFreq * 0.5, time + duration);
    }

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(1.3, time);
    filter.frequency.setValueAtTime(310, time);
    filter.frequency.exponentialRampToValueAtTime(980, time + Math.min(0.16, duration * 0.45));
    filter.frequency.exponentialRampToValueAtTime(480, time + duration);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gainVal, time + 0.045);
    env.gain.exponentialRampToValueAtTime(gainVal * 0.62, time + duration * 0.7);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(env);
    this.connectToBus(env, bus, pan, 0.58);

    oscA.start(time);
    oscB.start(time);
    oscA.stop(time + duration + 0.05);
    oscB.stop(time + duration + 0.05);
  }

  /** Dramatic Orchestral Cymbal Crash for Epic Downbeats & Transitions */
  private playCymbalCrash(time: number, accent = 1.0, pan = 0.12) {
    if (!this.ctx) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(this.ctx);

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2800, time);

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(6200, time);
    bp.Q.setValueAtTime(0.7, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.135 * accent, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.045 * accent, time + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 1.25);

    src.connect(hp);
    hp.connect(bp);
    bp.connect(gain);
    this.connectToBus(gain, 'music', pan, 0.62);
    src.start(time, 0, 1.3);
  }

  /** Distorted Electric Metal Power-Chord / Palm-Muted Chug routed through amp drive bus */
  private playPowerGuitarChug(opts: {
    time: number;
    freq: number;
    duration: number;
    gainVal: number;
    palmMute?: boolean;
    pan?: number;
  }) {
    if (!this.ctx) return;
    const { time, freq, duration, gainVal, palmMute = true, pan = 0 } = opts;
    const voices = palmMute ? [freq, freq * 1.498] : [freq, freq * 1.498, freq * 2];

    voices.forEach((vFreq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = i === 0 ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(vFreq, time);
      osc.detune.setValueAtTime(i % 2 === 0 ? -7 : 7, time);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.setValueAtTime(palmMute ? 2.4 : 1.3, time);
      filter.frequency.setValueAtTime(palmMute ? 1350 : 3400, time);
      filter.frequency.exponentialRampToValueAtTime(
        palmMute ? 360 : 1200,
        time + Math.min(duration, palmMute ? 0.12 : 0.45)
      );

      const env = this.ctx.createGain();
      const vGain = gainVal * (i === 0 ? 0.65 : 0.4);
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(vGain, time + 0.005);
      env.gain.exponentialRampToValueAtTime(
        palmMute ? vGain * 0.25 : vGain * 0.72,
        time + duration * 0.55
      );
      env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      osc.connect(filter);
      filter.connect(env);
      this.connectToBus(env, 'music_drive', pan + (i - 0.5) * 0.16, palmMute ? 0.12 : 0.28);
      osc.start(time);
      osc.stop(time + duration + 0.03);
    });
  }

  /** Punchy Sub-808 Bass with optional pitch glide for Phonk / Dark Trap */
  private playSub808(opts: {
    time: number;
    freq: number;
    endFreq?: number;
    duration: number;
    gainVal: number;
  }) {
    if (!this.ctx) return;
    const { time, freq, endFreq = freq, duration, gainVal } = opts;

    const sub = this.ctx.createOscillator();
    const harm = this.ctx.createOscillator();
    sub.type = 'sine';
    harm.type = 'triangle';
    sub.frequency.setValueAtTime(freq * 1.6, time);
    sub.frequency.exponentialRampToValueAtTime(freq, time + 0.025);
    harm.frequency.setValueAtTime(freq * 1.6, time);
    harm.frequency.exponentialRampToValueAtTime(freq, time + 0.025);

    if (endFreq !== freq) {
      sub.frequency.exponentialRampToValueAtTime(endFreq, time + duration * 0.85);
      harm.frequency.exponentialRampToValueAtTime(endFreq, time + duration * 0.85);
    }

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(310, time);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gainVal, time + 0.008);
    env.gain.exponentialRampToValueAtTime(gainVal * 0.74, time + duration * 0.5);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    sub.connect(lp);
    harm.connect(lp);
    lp.connect(env);
    this.connectToBus(env, 'music_drive', 0, 0.06);
    sub.start(time);
    harm.start(time);
    sub.stop(time + duration + 0.04);
    harm.stop(time + duration + 0.04);
  }

  /** Analog Driving Synthwave Saw Bassline */
  private playSynthBass(opts: {
    time: number;
    freq: number;
    duration: number;
    gainVal: number;
    cutoff?: number;
    pan?: number;
  }) {
    if (!this.ctx) return;
    const { time, freq, duration, gainVal, cutoff = 1800, pan = 0 } = opts;

    const oscA = this.ctx.createOscillator();
    const oscB = this.ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscB.type = 'sawtooth';
    oscA.frequency.setValueAtTime(freq, time);
    oscB.frequency.setValueAtTime(freq, time);
    oscA.detune.setValueAtTime(-8, time);
    oscB.detune.setValueAtTime(8, time);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(2.6, time);
    filter.frequency.setValueAtTime(cutoff, time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(180, freq * 2.1), time + duration);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gainVal, time + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(env);
    this.connectToBus(env, 'music', pan, 0.18);
    oscA.start(time);
    oscB.start(time);
    oscA.stop(time + duration + 0.03);
    oscB.stop(time + duration + 0.03);
  }

  /** Iconic Phonk TR-808 Cowbell Hook routed through overdrive */
  private playPhonkCowbell(opts: {
    time: number;
    freq: number;
    duration: number;
    gainVal: number;
    pan?: number;
  }) {
    if (!this.ctx) return;
    const { time, freq, duration, gainVal, pan = 0 } = opts;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = 'square';
    osc2.type = 'square';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.482, time);

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(freq * 1.65, time);
    bp.Q.setValueAtTime(1.85, time);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gainVal, time + 0.003);
    env.gain.exponentialRampToValueAtTime(gainVal * 0.35, time + duration * 0.35);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc1.connect(bp);
    osc2.connect(bp);
    bp.connect(env);
    this.connectToBus(env, 'music_drive', pan, 0.34);
    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + duration + 0.03);
    osc2.stop(time + duration + 0.03);
  }

  /** Wide Stadium Supersaw / Cyberpunk Lead Synth */
  private playSupersawLead(opts: {
    time: number;
    freq: number;
    duration: number;
    gainVal: number;
    pan?: number;
    wet?: number;
  }) {
    if (!this.ctx) return;
    const { time, freq, duration, gainVal, pan = 0, wet = 0.38 } = opts;

    const detunes = [-15, 0, 15];
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(1.5, time);
    filter.frequency.setValueAtTime(2200, time);
    filter.frequency.exponentialRampToValueAtTime(4200, time + Math.min(0.08, duration * 0.3));
    filter.frequency.exponentialRampToValueAtTime(1900, time + duration);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gainVal, time + 0.012);
    env.gain.setValueAtTime(gainVal * 0.8, time + Math.max(0.02, duration * 0.65));
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    filter.connect(env);
    this.connectToBus(env, 'music', pan, wet);

    detunes.forEach((d) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq * 0.97, time);
      osc.frequency.exponentialRampToValueAtTime(freq, time + 0.028);
      osc.detune.setValueAtTime(d, time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + duration + 0.04);
    });
  }

  /** Colossal Action-Trailer Low Brass + Sub BRAAAM Drop */
  private playTrailerBraaam(opts: {
    time: number;
    freq: number;
    duration: number;
    gainVal: number;
  }) {
    if (!this.ctx) return;
    const { time, freq, duration, gainVal } = opts;
    [freq, freq * 1.498, freq * 2].forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f * 0.96, time);
      osc.frequency.exponentialRampToValueAtTime(f, time + 0.07);
      osc.detune.setValueAtTime((idx - 1) * 11, time);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.setValueAtTime(1.8, time);
      filter.frequency.setValueAtTime(240, time);
      filter.frequency.exponentialRampToValueAtTime(1450, time + Math.min(0.24, duration * 0.35));
      filter.frequency.exponentialRampToValueAtTime(380, time + duration);

      const env = this.ctx.createGain();
      const vGain = gainVal * (idx === 0 ? 0.65 : 0.36);
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(vGain, time + 0.045);
      env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      osc.connect(filter);
      filter.connect(env);
      this.connectToBus(env, 'music_drive', (idx - 1) * 0.2, 0.42);
      osc.start(time);
      osc.stop(time + duration + 0.05);
    });
  }

  /** Modern Action Rock / Metal / Phonk / Trap Drum Kit */
  private playModernKit(
    time: number,
    piece: 'kick_punch' | 'snare_crack' | 'hat_closed' | 'hat_open' | 'trap_rim',
    accent = 1.0
  ) {
    if (!this.ctx) return;

    if (piece === 'kick_punch') {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(155, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.065);
      osc.frequency.exponentialRampToValueAtTime(32, time + 0.16);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(0.48 * accent, time + 0.003);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.2);

      osc.connect(env);
      this.connectToBus(env, 'music', 0, 0.12);
      osc.start(time);
      osc.stop(time + 0.22);

      // Tight beater transient click
      const click = this.ctx.createBufferSource();
      click.buffer = this.getNoiseBuffer(this.ctx);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2400, time);
      bp.Q.setValueAtTime(1.4, time);
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.0001, time);
      cg.gain.linearRampToValueAtTime(0.22 * accent, time + 0.002);
      cg.gain.exponentialRampToValueAtTime(0.0001, time + 0.025);
      click.connect(bp);
      bp.connect(cg);
      this.connectToBus(cg, 'music', 0, 0.08);
      click.start(time, Math.random() * 0.4, 0.035);
      return;
    }

    if (piece === 'snare_crack') {
      const body = this.ctx.createOscillator();
      body.type = 'triangle';
      body.frequency.setValueAtTime(205, time);
      body.frequency.exponentialRampToValueAtTime(112, time + 0.08);
      const bg = this.ctx.createGain();
      bg.gain.setValueAtTime(0.0001, time);
      bg.gain.linearRampToValueAtTime(0.24 * accent, time + 0.002);
      bg.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);
      body.connect(bg);
      this.connectToBus(bg, 'music', -0.06, 0.26);
      body.start(time);
      body.stop(time + 0.13);

      const snap = this.ctx.createBufferSource();
      snap.buffer = this.getNoiseBuffer(this.ctx);
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1350, time);
      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime(0.0001, time);
      sg.gain.linearRampToValueAtTime(0.24 * accent, time + 0.002);
      sg.gain.exponentialRampToValueAtTime(0.0001, time + 0.145);
      snap.connect(hp);
      hp.connect(sg);
      this.connectToBus(sg, 'music', 0.06, 0.34);
      snap.start(time, Math.random() * 0.4, 0.16);
      return;
    }

    if (piece === 'trap_rim') {
      const osc = this.ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(420, time);
      osc.frequency.exponentialRampToValueAtTime(195, time + 0.032);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1150, time);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(0.16 * accent, time + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);
      osc.connect(bp);
      bp.connect(g);
      this.connectToBus(g, 'music', -0.1, 0.22);
      osc.start(time);
      osc.stop(time + 0.07);
      return;
    }

    // Crisp Hi-Hats
    const isOpen = piece === 'hat_open';
    const src = this.ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(this.ctx);
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(isOpen ? 5600 : 7200, time);
    const dur = isOpen ? 0.18 : 0.038;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime((isOpen ? 0.11 : 0.075) * accent, time + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(hp);
    hp.connect(g);
    this.connectToBus(g, 'music', isOpen ? 0.2 : -0.18, isOpen ? 0.28 : 0.14);
    src.start(time, Math.random() * 0.5, dur + 0.02);
  }

  // === 128-STEP (8-BAR x 16TH-NOTE) MULTI-GENRE HIGH-ENERGY SOUNDTRACK ENGINE ===
  private scheduleMusicStep(step: number, time: number) {
    const bar = Math.floor(step / 16); // 0..7
    const sub = step % 16; // 0..15 (16th notes)
    const eighth = sub % 2 === 0 ? Math.floor(sub / 2) : -1;
    const stepSec = this.getStepDurationSec();

    // ------------------------------------------------------------------
    // 1. BATTLE MOOD: 146 BPM INDUSTRIAL METAL / CYBERPUNK BOSS RIFF (E Phrygian)
    // ------------------------------------------------------------------
    if (this.musicMood === 'battle') {
      const roots = [N.E2, N.E2, N.F2, N.G2, N.E2, N.C2, N.D2, N.B1];
      const root = roots[bar];

      // Crash cymbal on section launches
      if ((bar === 0 || bar === 4) && sub === 0) {
        this.playCymbalCrash(time, 0.95, 0.15);
        this.playTrailerBraaam({ time, freq: root, duration: 1.25, gainVal: 0.16 });
      }

      // Metal Double-Kick + Stadium Snare + Trash Hats
      const kickPattern =
        sub === 0 || sub === 3 || sub === 6 || sub === 8 || sub === 10 || (bar % 2 === 1 && sub === 14);
      if (kickPattern) {
        this.playModernKit(time, 'kick_punch', sub === 0 || sub === 8 ? 1.1 : 0.88);
      }
      if (sub === 4 || sub === 12) {
        this.playModernKit(time, 'snare_crack', 1.05);
      }
      if (sub % 2 === 0) {
        this.playModernKit(
          time,
          sub === 2 || sub === 10 ? 'hat_open' : 'hat_closed',
          sub % 4 === 0 ? 0.9 : 0.65
        );
      }
      if (bar === 7 && sub >= 12) {
        this.playModernKit(time, 'snare_crack', 0.8 + (sub - 12) * 0.1);
      }

      // Aggressive Heavy Electric Guitar Power-Chord Chugs
      const riffNotes = [
        root, root, root, root * 1.189, root, root, N.G2, root,
        root, root, N.F2, root, N.G2, root, N.A2, N.F2,
      ];
      const isOpenChord = sub === 0 || (bar % 2 === 1 && sub === 12);
      if (
        sub === 0 || sub === 2 || sub === 3 || sub === 6 ||
        sub === 8 || sub === 10 || sub === 11 || sub === 12 || sub === 14
      ) {
        this.playPowerGuitarChug({
          time,
          freq: isOpenChord ? root : riffNotes[sub],
          duration: isOpenChord ? stepSec * 3.8 : stepSec * 1.45,
          gainVal: isOpenChord ? 0.165 : 0.125,
          palmMute: !isOpenChord,
          pan: sub % 4 === 0 ? -0.24 : 0.24,
        });
      }

      // Sub Punch underneath open hits
      if (sub === 0 || sub === 8) {
        this.playSub808({
          time,
          freq: root * 0.5,
          duration: stepSec * 5.2,
          gainVal: 0.24,
        });
      }

      // Shredding Supersaw Boss Lead Riff
      if (eighth >= 0) {
        const battleRiff: (number | null)[] = [
          N.E4, null, N.G4, N.F4, N.E4, N.G4, N.B4, N.A4,
          N.E4, N.F4, N.G4, N.B4, N.C5, null, N.B4, N.G4,
          N.F4, null, N.A4, N.G4, N.F4, N.E4, N.D4, N.F4,
          N.G4, N.A4, N.B4, null, N.C5, N.B4, N.A4, N.G4,
          N.E5, null, N.B4, N.C5, N.E5, N.D5, N.C5, N.B4,
          N.C5, null, N.G4, N.A4, N.C5, N.B4, N.A4, N.G4,
          N.D5, N.C5, N.B4, N.A4, N.G4, N.F4, N.E4, N.D4,
          N.B4, null, N.E5, null, N.D5, N.C5, N.B4, N.A4,
        ];
        const lNote = battleRiff[bar * 8 + eighth];
        if (lNote) {
          this.playSupersawLead({
            time,
            freq: lNote,
            duration: stepSec * 3.2,
            gainVal: bar >= 4 ? 0.105 : 0.088,
            pan: 0.14,
            wet: 0.36,
          });
        }
      }
      return;
    }

    // ------------------------------------------------------------------
    // 2. TITLE SCREEN: 126 BPM DARK DRIFT PHONK / ACTION ANTHEM (C Minor)
    // ------------------------------------------------------------------
    if (this.musicMood === 'title') {
      const bassRoots = [N.C2, N.C2, N.Ab1, N.G1, N.C2, N.Ab1, N.F1, N.G1];
      const bRoot = bassRoots[bar];

      if ((bar === 0 || bar === 4) && sub === 0) {
        this.playTrailerBraaam({ time, freq: N.C2, duration: 1.5, gainVal: 0.18 });
        this.playCymbalCrash(time, 0.85, -0.14);
      }

      // Hard-Hitting 808 Phonk Beat + Rolling Hi-Hats
      if (sub === 0 || sub === 6 || sub === 10 || (bar % 2 === 1 && sub === 14)) {
        this.playModernKit(time, 'kick_punch', sub === 0 ? 1.15 : 0.95);
        this.playSub808({
          time,
          freq: bRoot,
          endFreq: sub === 14 ? bRoot * 1.18 : bRoot * 0.94,
          duration: sub === 0 ? stepSec * 5.5 : stepSec * 3.2,
          gainVal: sub === 0 ? 0.3 : 0.24,
        });
      }
      if (sub === 8) {
        this.playModernKit(time, 'snare_crack', 1.08);
      } else if (sub === 3 || sub === 13) {
        this.playModernKit(time, 'trap_rim', 0.72);
      }
      // Signature fast trap hi-hat stutter
      if (sub % 2 === 0 || (bar % 2 === 1 && sub >= 12)) {
        this.playModernKit(time, 'hat_closed', sub >= 12 ? 0.75 : 0.65);
      }

      // Iconic Distorted Phonk Cowbell Melody (C5 - Eb5 - G5 - Ab5 - G5 - F5)
      if (eighth >= 0) {
        const phonkHook: (number | null)[] = [
          N.C5, N.Eb5, N.G5, null, N.C5, N.Eb5, N.G5, N.Ab5,
          N.G5, null, N.Eb5, N.F5, N.Eb5, N.D5, N.C5, null,
          N.Ab4, N.C5, N.Eb5, null, N.Ab4, N.C5, N.Eb5, N.G5,
          N.G4, N.B4, N.D5, N.G5, N.F5, N.D5, N.C5, N.B4,
          N.C5, N.G5, N.Eb5, N.G5, N.C5, N.Ab5, N.G5, N.Eb5,
          N.Ab4, N.Eb5, N.C5, N.Eb5, N.G5, N.F5, N.Eb5, N.C5,
          N.F4, N.Ab4, N.C5, N.Eb5, N.F5, N.Eb5, N.C5, N.Ab4,
          N.G4, N.D5, N.B4, N.G5, N.D5, N.B4, N.G4, null,
        ];
        const pNote = phonkHook[bar * 8 + eighth];
        if (pNote) {
          this.playPhonkCowbell({
            time,
            freq: pNote,
            duration: stepSec * 2.4,
            gainVal: bar >= 4 ? 0.14 : 0.12,
            pan: eighth % 2 === 0 ? -0.12 : 0.12,
          });
        }
      }

      // Dark Reese Power Chord Bed on Downbeats
      if (sub === 0) {
        this.playPowerGuitarChug({
          time,
          freq: bRoot * 2,
          duration: stepSec * 14,
          gainVal: 0.085,
          palmMute: false,
          pan: 0,
        });
      }
      return;
    }

    // ------------------------------------------------------------------
    // 3. LAB / SKILLS MOOD: 98 BPM HEAVY DARK TRAP / BASS FORGE (F# Minor)
    // ------------------------------------------------------------------
    if (this.musicMood === 'lab') {
      const trapRoots = [N.Fs1, N.Fs1, N.D2, N.Cs2, N.Fs1, N.B1, N.D2, N.Cs2];
      const tRoot = trapRoots[bar];

      if (sub === 0 || sub === 6 || sub === 11) {
        this.playModernKit(time, 'kick_punch', sub === 0 ? 1.12 : 0.85);
        this.playSub808({
          time,
          freq: tRoot,
          endFreq: sub === 11 ? tRoot * 1.25 : tRoot,
          duration: sub === 0 ? stepSec * 6.5 : stepSec * 3.5,
          gainVal: sub === 0 ? 0.3 : 0.22,
        });
      }
      if (sub === 8) {
        this.playModernKit(time, 'snare_crack', 1.0);
      } else if (sub === 4 || sub === 14) {
        this.playModernKit(time, 'trap_rim', 0.65);
      }
      if (sub % 2 === 0 || (bar % 2 === 1 && sub >= 10 && sub <= 14)) {
        this.playModernKit(time, sub === 14 ? 'hat_open' : 'hat_closed', 0.68);
      }

      // Dark Pluck Bell / Cyber Arp
      const trapArp = [N.Fs4, N.A4, N.Cs5, N.E5, N.Cs5, N.A4, N.Fs5, N.Cs5];
      if (sub % 2 === 0) {
        this.playSupersawLead({
          time,
          freq: trapArp[(sub / 2 + bar) % trapArp.length],
          duration: stepSec * 2.1,
          gainVal: sub % 4 === 0 ? 0.068 : 0.045,
          pan: sub % 4 === 0 ? -0.25 : 0.25,
          wet: 0.45,
        });
      }

      if (sub === 0 && bar % 2 === 0) {
        this.playTrailerBraaam({ time, freq: tRoot * 2, duration: 1.4, gainVal: 0.11 });
      }
      return;
    }

    // ------------------------------------------------------------------
    // 4. EXPLORE / HUB / MAP MOOD: 122 BPM DARK SYNTHWAVE / OUTRUN ROCK (A Minor)
    // ------------------------------------------------------------------
    const waveProg = [
      { bass: N.A1, lead: [N.A4, null, N.E5, N.C5, N.D5, null, N.C5, N.B4] },
      { bass: N.F1, lead: [N.A4, null, N.F5, N.C5, N.E5, null, N.D5, N.C5] },
      { bass: N.G1, lead: [N.G4, null, N.D5, N.B4, N.C5, null, N.B4, N.G4] },
      { bass: N.E1, lead: [N.E4, N.G4, N.B4, N.E5, N.D5, N.B4, N.G4, null] },
      { bass: N.A1, lead: [N.A5, null, N.E5, N.G5, N.F5, N.E5, N.D5, N.C5] },
      { bass: N.D2, lead: [N.D5, null, N.F5, N.A5, N.G5, N.F5, N.E5, N.D5] },
      { bass: N.F1, lead: [N.C5, null, N.A4, N.C5, N.E5, null, N.D5, N.C5] },
      { bass: N.E1, lead: [N.B4, null, N.E5, null, N.Ab4, N.B4, N.D5, N.E5] },
    ];
    const wBar = waveProg[bar];

    if ((bar === 0 || bar === 4) && sub === 0) {
      this.playCymbalCrash(time, 0.78, 0.18);
    }

    // Punchy Four-on-the-Floor Action Groove + Gated Synthwave Snare
    if (sub % 4 === 0) {
      this.playModernKit(time, 'kick_punch', sub === 0 ? 1.05 : 0.92);
    }
    if (sub === 4 || sub === 12) {
      this.playModernKit(time, 'snare_crack', 0.95);
    }
    if (sub % 4 === 2) {
      this.playModernKit(time, 'hat_open', 0.72);
    } else if (sub % 2 === 1) {
      this.playModernKit(time, 'hat_closed', 0.52);
    }

    // Driving Rolling 16th-Note Octave Synthwave Bass
    this.playSynthBass({
      time,
      freq: sub % 2 === 0 ? wBar.bass : wBar.bass * 2,
      duration: stepSec * 1.15,
      gainVal: sub % 4 === 0 ? 0.145 : sub % 4 === 2 ? 0.115 : 0.088,
      cutoff: sub === 0 ? 2400 : 1550,
      pan: -0.1,
    });

    // Analog Poly Pad on Downbeats
    if (sub === 0) {
      [wBar.bass * 4, wBar.bass * 6, wBar.bass * 8].forEach((f, idx) => {
        this.playBowedVoice({
          bus: 'music',
          time,
          freq: f,
          duration: stepSec * 14,
          gainVal: 0.036,
          attack: 0.08,
          filterFreq: 1850,
          pan: (idx - 1) * 0.35,
          wet: 0.45,
        });
      });
    }

    // Bright Outrun Lead Hook
    if (eighth >= 0) {
      const mNote = wBar.lead[eighth];
      if (mNote) {
        this.playSupersawLead({
          time,
          freq: mNote,
          duration: stepSec * 3.1,
          gainVal: 0.085,
          pan: 0.15,
          wet: 0.38,
        });
      }
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 1.6);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.1848) * 0.22));
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private playTone(
    freqOrOpts: number | ToneOptions,
    endFreqArg?: number,
    durationArg = 0.12,
    typeArg: OscillatorType = 'sine',
    gainValArg = 0.08,
    delayArg = 0,
    attackArg = 0.012,
    lowpassFreqArg?: number
  ) {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx || !this.sfxDryGain) return;

    const opts: ToneOptions =
      typeof freqOrOpts === 'object'
        ? freqOrOpts
        : {
            freq: freqOrOpts,
            endFreq: endFreqArg,
            duration: durationArg,
            type: typeArg,
            gainVal: gainValArg,
            delay: delayArg,
            attack: attackArg,
            lowpassFreq: lowpassFreqArg,
          };

    const {
      freq,
      endFreq = freq,
      duration,
      type = 'sine',
      gainVal = 0.08,
      delay = 0,
      attack = 0.01,
      lowpassFreq,
      highpassFreq,
      pan = 0,
      wet = 0.28,
    } = opts;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(22, freq), now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(22, endFreq),
        now + duration
      );
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    let chain: AudioNode = osc;
    if (highpassFreq) {
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(highpassFreq, now);
      chain.connect(hp);
      chain = hp;
    }
    if (lowpassFreq) {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(lowpassFreq, now);
      chain.connect(lp);
      chain = lp;
    }
    chain.connect(gain);
    this.connectToBus(gain, 'sfx', pan, wet);
    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  private playFilteredNoise(options: {
    duration: number;
    filterType: BiquadFilterType;
    startFreq: number;
    endFreq: number;
    q?: number;
    gainVal?: number;
    delay?: number;
    attack?: number;
    pan?: number;
    wet?: number;
  }) {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx || !this.sfxDryGain) return;

    const {
      duration,
      filterType,
      startFreq,
      endFreq,
      q = 1.2,
      gainVal = 0.12,
      delay = 0,
      attack = 0.01,
      pan = 0,
      wet = 0.24,
    } = options;

    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const maxOffset = Math.max(0, src.buffer.duration - duration - 0.05);
    const offset = Math.random() * maxOffset;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, now);
    filter.frequency.setValueAtTime(Math.max(30, startFreq), now);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(30, endFreq),
      now + duration
    );

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    this.connectToBus(gain, 'sfx', pan, wet);
    src.start(now, offset, duration + 0.02);
  }

  // === REALISTIC BATTLEFIELD FOLEY PRIMITIVES (NO BELL DINGS OR SYNTH SWEEPS) ===
  private playClangTransient(
    freqA: number,
    freqB: number,
    duration: number,
    gainVal: number,
    delay = 0,
    pan = 0,
    wet = 0.22
  ) {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx || !this.sfxDryGain) return;

    const now = ctx.currentTime + delay;
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscB.type = 'triangle';
    oscA.frequency.setValueAtTime(Math.max(120, freqA), now);
    oscA.frequency.exponentialRampToValueAtTime(Math.max(110, freqA * 0.86), now + duration);
    oscB.frequency.setValueAtTime(Math.max(160, freqB), now);
    oscB.frequency.exponentialRampToValueAtTime(Math.max(140, freqB * 0.82), now + duration);

    const grit = ctx.createWaveShaper();
    grit.curve = this.createSaturationCurve(22);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(Math.min(4800, (freqA + freqB) * 0.52), now);
    bp.frequency.exponentialRampToValueAtTime(1150, now + duration);
    bp.Q.setValueAtTime(2.6, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gainVal, now + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    oscA.connect(grit);
    oscB.connect(grit);
    grit.connect(bp);
    bp.connect(env);
    this.connectToBus(env, 'sfx', pan, wet);

    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + duration + 0.025);
    oscB.stop(now + duration + 0.025);
  }

  private playSteelClash(intensity = 1.0, pan = 0, delay = 0.014) {
    const jitter = 0.92 + Math.random() * 0.16;
    // Fast whistling blade slash through air before impact
    this.playFilteredNoise({
      duration: 0.075,
      filterType: 'bandpass',
      startFreq: 2350 * jitter,
      endFreq: 520,
      q: 1.35,
      gainVal: 0.17 * intensity,
      attack: 0.003,
      pan,
      wet: 0.2,
    });
    // Raw gritty iron/steel blade clash (short inharmonic saturated transient, zero bell "ding")
    this.playClangTransient(
      1960 * jitter,
      2910 * jitter,
      0.044,
      0.092 * intensity,
      delay,
      pan,
      0.22
    );
    // Sharp metal edge spark & armor plate scrape
    this.playFilteredNoise({
      duration: 0.048,
      filterType: 'bandpass',
      startFreq: 3450 * jitter,
      endFreq: 1120,
      q: 2.1,
      gainVal: 0.17 * intensity,
      delay,
      attack: 0.001,
      pan,
      wet: 0.24,
    });
    // Secondary glancing steel slide off guard/blade
    this.playFilteredNoise({
      duration: 0.042,
      filterType: 'highpass',
      startFreq: 2650 * jitter,
      endFreq: 1280,
      q: 1.7,
      gainVal: 0.125 * intensity,
      delay: delay + 0.022,
      attack: 0.002,
      pan: pan + 0.08,
      wet: 0.24,
    });
    // Crisp wrist/hilt mechanical jolt
    this.playTone({
      freq: 148 * jitter,
      endFreq: 52,
      duration: 0.048,
      type: 'triangle',
      gainVal: 0.095 * intensity,
      delay,
      attack: 0.002,
      lowpassFreq: 420,
      pan,
      wet: 0.15,
    });
  }

  private playHeavyImpactFoley(intensity = 1.0, pan = 0, weight = 1.0, delay = 0.008) {
    const jitter = 0.94 + Math.random() * 0.12;
    // Deep organic body/armor chest thud
    this.playTone({
      freq: (92 * jitter) / Math.sqrt(weight),
      endFreq: 24,
      duration: 0.21 * weight,
      type: 'sine',
      gainVal: 0.22 * intensity,
      delay,
      attack: 0.003,
      pan,
      wet: 0.3,
    });
    // Coarse leather / iron armor crunch transient
    this.playFilteredNoise({
      duration: 0.1,
      filterType: 'bandpass',
      startFreq: 740 * jitter,
      endFreq: 138,
      q: 1.15,
      gainVal: 0.21 * intensity,
      delay: delay + 0.003,
      attack: 0.003,
      pan,
      wet: 0.24,
    });
  }

  public playStoneCrumble(pan = 0) {
    const jitter = 0.93 + Math.random() * 0.14;
    // Initial heavy boulder fracture thud
    this.playTone({
      freq: 76 * jitter,
      endFreq: 22,
      duration: 0.28,
      type: 'sine',
      gainVal: 0.22,
      attack: 0.004,
      pan,
      wet: 0.38,
    });
    // Staggered falling rock chunks & shattering stone crunch
    [0, 0.055, 0.125, 0.205].forEach((d, idx) => {
      this.playFilteredNoise({
        duration: 0.14 - idx * 0.015,
        filterType: 'bandpass',
        startFreq: (680 - idx * 120) * jitter,
        endFreq: 110,
        q: 1.35,
        gainVal: 0.19 - idx * 0.025,
        delay: d,
        attack: 0.003,
        pan: pan + (idx % 2 === 0 ? -0.1 : 0.1),
        wet: 0.34,
      });
    });
    // Settling gravel/dust rubble rumble
    this.playFilteredNoise({
      duration: 0.34,
      filterType: 'lowpass',
      startFreq: 310,
      endFreq: 68,
      q: 0.9,
      gainVal: 0.16,
      delay: 0.04,
      attack: 0.012,
      pan,
      wet: 0.3,
    });
  }

  public playUnitDeath(material: DeathMaterialKind, pan = 0) {
    if (!this.enabled) return;
    const jitter = 0.94 + Math.random() * 0.12;
    switch (material) {
      case 'stone': {
        this.playStoneCrumble(pan);
        break;
      }
      case 'crystal': {
        // Shattering glacier/crystal fractures (highpass crackle, zero bell sine ding)
        this.playHeavyImpactFoley(0.95, pan, 1.05, 0);
        [0, 0.042, 0.095].forEach((d, idx) => {
          this.playFilteredNoise({
            duration: 0.095,
            filterType: 'bandpass',
            startFreq: (2400 - idx * 360) * jitter,
            endFreq: 680,
            q: 2.3,
            gainVal: 0.16 - idx * 0.02,
            delay: d,
            attack: 0.002,
            pan: pan + (idx % 2 === 0 ? -0.12 : 0.12),
            wet: 0.38,
          });
        });
        break;
      }
      case 'wood': {
        // Heavy timber trunk crack & forest fall onto earth
        [0, 0.048].forEach((d, idx) => {
          this.playFilteredNoise({
            duration: 0.075,
            filterType: 'bandpass',
            startFreq: (1180 - idx * 240) * jitter,
            endFreq: 260,
            q: 2.0,
            gainVal: 0.18,
            delay: d,
            attack: 0.002,
            pan,
            wet: 0.32,
          });
        });
        this.playHeavyImpactFoley(1.05, pan, 1.32, 0.09);
        break;
      }
      case 'flame': {
        // Extinguished ember gust & collapsing magma ash
        this.playHeavyImpactFoley(0.85, pan, 1.0, 0.01);
        this.playFilteredNoise({
          duration: 0.28,
          filterType: 'bandpass',
          startFreq: 1050 * jitter,
          endFreq: 195,
          q: 1.35,
          gainVal: 0.17,
          attack: 0.008,
          pan,
          wet: 0.4,
        });
        break;
      }
      case 'spectral': {
        // Hollow spirit-wind exhale vanishing into ether
        this.playTone({
          freq: 74,
          endFreq: 26,
          duration: 0.28,
          type: 'sine',
          gainVal: 0.12,
          attack: 0.015,
          pan,
          wet: 0.5,
        });
        this.playFilteredNoise({
          duration: 0.34,
          filterType: 'bandpass',
          startFreq: 820 * jitter,
          endFreq: 135,
          q: 2.1,
          gainVal: 0.15,
          attack: 0.02,
          pan,
          wet: 0.52,
        });
        break;
      }
      case 'flesh':
      default: {
        // Heavy armored body / creature collapse onto battlefield ground
        this.playHeavyImpactFoley(0.95, pan, 1.24, 0.01);
        this.playFilteredNoise({
          duration: 0.14,
          filterType: 'lowpass',
          startFreq: 420 * jitter,
          endFreq: 105,
          q: 1.0,
          gainVal: 0.14,
          delay: 0.085,
          attack: 0.008,
          pan,
          wet: 0.26,
        });
        break;
      }
    }
  }

  // === EXPRESSIVE ARCANE & ELEMENTAL MAGIC SURGE ("صدای جادو") ===
  private playMagicSurge(element: ElementType, intensity = 1.0, pan = 0) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const jitter = 0.95 + Math.random() * 0.1;

    // Swirling arcane energy vortex through air
    this.playFilteredNoise({
      duration: 0.25,
      filterType: 'bandpass',
      startFreq: 260 * jitter,
      endFreq: 1750,
      q: 2.0,
      gainVal: 0.14 * intensity,
      attack: 0.022,
      pan,
      wet: 0.46,
    });

    // Warm dark-fantasy spell harmonic surge (bowed chord breath, zero sharp dings)
    const rootByElem: Record<ElementType, number> = {
      pyro: N.D3,
      volt: N.E3,
      hydro: N.C3,
      terra: N.A2,
      void: N.Cs3,
    };
    const root = rootByElem[element] || N.D3;
    this.playBowedVoice({
      bus: 'sfx',
      time: now,
      freq: root,
      duration: 0.26,
      gainVal: 0.068 * intensity,
      attack: 0.028,
      filterFreq: 1080,
      pan,
      wet: 0.5,
    });
    this.playBowedVoice({
      bus: 'sfx',
      time: now + 0.02,
      freq: root * 1.5,
      duration: 0.24,
      gainVal: 0.048 * intensity,
      attack: 0.032,
      filterFreq: 1320,
      pan: pan * 0.6,
      wet: 0.52,
    });

    // Crisp elemental magic release snap
    this.playFilteredNoise({
      duration: 0.12,
      filterType: 'bandpass',
      startFreq: element === 'volt' ? 3200 : element === 'hydro' ? 2100 : 1450,
      endFreq: 480,
      q: 1.85,
      gainVal: 0.13 * intensity,
      delay: 0.045,
      attack: 0.005,
      pan,
      wet: 0.44,
    });
  }

  // === ELEMENTAL BATTLEFIELD AUDIO SIGNATURES (NATURAL, ZERO ARCADE SWEEP) ===
  private playElementLayer(element: ElementType, intensity = 1.0, pan = 0) {
    switch (element) {
      case 'pyro': {
        // Real roaring flame blast + ember crackles
        this.playFilteredNoise({
          duration: 0.28,
          filterType: 'bandpass',
          startFreq: 195,
          endFreq: 940,
          q: 0.9,
          gainVal: 0.22 * intensity,
          attack: 0.01,
          pan,
          wet: 0.34,
        });
        this.playHeavyImpactFoley(intensity * 0.72, pan, 0.9, 0.01);
        [0.03, 0.085, 0.145].forEach((d) => {
          this.playFilteredNoise({
            duration: 0.032,
            filterType: 'bandpass',
            startFreq: 1850 + Math.random() * 850,
            endFreq: 920,
            q: 2.0,
            gainVal: 0.085 * intensity,
            delay: d,
            attack: 0.002,
            pan,
          });
        });
        break;
      }
      case 'volt': {
        // Sharp thunderclap snap + deep rolling thunder rumble (no laser buzz)
        this.playFilteredNoise({
          duration: 0.08,
          filterType: 'highpass',
          startFreq: 2100,
          endFreq: 720,
          q: 1.25,
          gainVal: 0.21 * intensity,
          attack: 0.002,
          pan,
          wet: 0.42,
        });
        this.playFilteredNoise({
          duration: 0.32,
          filterType: 'lowpass',
          startFreq: 280,
          endFreq: 46,
          q: 0.85,
          gainVal: 0.21 * intensity,
          delay: 0.025,
          attack: 0.006,
          pan,
          wet: 0.45,
        });
        break;
      }
      case 'hydro': {
        // Crashing wave surge + crisp ice crystal fracture
        this.playFilteredNoise({
          duration: 0.28,
          filterType: 'bandpass',
          startFreq: 320,
          endFreq: 1420,
          q: 1.25,
          gainVal: 0.21 * intensity,
          attack: 0.012,
          pan,
          wet: 0.42,
        });
        this.playFilteredNoise({
          duration: 0.09,
          filterType: 'highpass',
          startFreq: 2200,
          endFreq: 1100,
          q: 1.6,
          gainVal: 0.11 * intensity,
          delay: 0.03,
          attack: 0.002,
          pan,
          wet: 0.38,
        });
        break;
      }
      case 'terra': {
        // Seismic earth slam + tumbling rock gravel
        this.playHeavyImpactFoley(intensity, pan, 1.35, 0.004);
        this.playFilteredNoise({
          duration: 0.25,
          filterType: 'lowpass',
          startFreq: 520,
          endFreq: 74,
          q: 1.1,
          gainVal: 0.23 * intensity,
          delay: 0.012,
          attack: 0.005,
          pan,
          wet: 0.36,
        });
        break;
      }
      case 'void': {
        // Heavy hollow wind implosion + deep sub pressure
        this.playTone({
          freq: 84,
          endFreq: 26,
          duration: 0.28,
          type: 'sine',
          gainVal: 0.19 * intensity,
          attack: 0.01,
          pan,
          wet: 0.48,
        });
        this.playFilteredNoise({
          duration: 0.28,
          filterType: 'bandpass',
          startFreq: 860,
          endFreq: 165,
          q: 2.0,
          gainVal: 0.17 * intensity,
          attack: 0.016,
          pan,
          wet: 0.5,
        });
        break;
      }
    }
  }

  // === NATURAL BATTLEFIELD WEAPON & IMPACT FOLEY ===
  private playWeaponStyleLayer(style: AttackAnimStyle, intensity = 1.0, pan = 0) {
    const jitter = 0.93 + Math.random() * 0.14;

    switch (style) {
      case 'blade_dash':
      case 'solar_slash': {
        this.playSteelClash(intensity, pan, 0.012);
        if (intensity >= 0.85) {
          this.playSteelClash(intensity * 0.58, -pan * 0.6, 0.052);
        }
        this.playHeavyImpactFoley(intensity * 0.68, pan, 0.8, 0.016);
        break;
      }
      case 'axe_cleave': {
        // Heavy air swing -> brutal armor/bone cleave impact + steel bite
        this.playFilteredNoise({
          duration: 0.14,
          filterType: 'bandpass',
          startFreq: 960 * jitter,
          endFreq: 185,
          q: 1.0,
          gainVal: 0.22 * intensity,
          attack: 0.005,
          pan,
        });
        this.playHeavyImpactFoley(intensity * 1.05, pan, 1.15, 0.016);
        this.playSteelClash(intensity * 0.62, pan, 0.02);
        break;
      }
      case 'hammer_smash': {
        // Crushing warhammer blow + shattered stone/plate crunch
        this.playHeavyImpactFoley(intensity * 1.18, pan, 1.45, 0.006);
        this.playFilteredNoise({
          duration: 0.24,
          filterType: 'lowpass',
          startFreq: 680,
          endFreq: 86,
          q: 0.95,
          gainVal: 0.24 * intensity,
          delay: 0.014,
          attack: 0.003,
          pan,
          wet: 0.36,
        });
        break;
      }
      case 'stinger_pierce': {
        // Sharp air whip + tight armor puncture thump
        this.playFilteredNoise({
          duration: 0.08,
          filterType: 'bandpass',
          startFreq: 2450 * jitter,
          endFreq: 760,
          q: 1.5,
          gainVal: 0.17 * intensity,
          attack: 0.002,
          pan,
        });
        this.playHeavyImpactFoley(intensity * 0.78, pan, 0.72, 0.014);
        break;
      }
      case 'wing_breath': {
        // Deep rushing air gust + wing buffet
        this.playFilteredNoise({
          duration: 0.26,
          filterType: 'lowpass',
          startFreq: 620,
          endFreq: 135,
          q: 0.85,
          gainVal: 0.22 * intensity,
          attack: 0.018,
          pan,
          wet: 0.4,
        });
        this.playHeavyImpactFoley(intensity * 0.7, pan, 1.05, 0.02);
        break;
      }
      case 'frost_nova': {
        // Ice crystal crack & frost wind burst
        this.playHeavyImpactFoley(intensity * 0.8, pan, 0.95, 0.008);
        [0, 0.032, 0.068].forEach((d, idx) => {
          this.playFilteredNoise({
            duration: 0.08,
            filterType: 'bandpass',
            startFreq: (1820 - idx * 240) * jitter,
            endFreq: 640,
            q: 2.3,
            gainVal: 0.14 * intensity,
            delay: d,
            attack: 0.002,
            pan,
            wet: 0.4,
          });
        });
        break;
      }
      case 'staff_cast': {
        // Genuine resonant spell surge + concussive arcane burst
        this.playMagicSurge('void', intensity * 0.76, pan);
        this.playHeavyImpactFoley(intensity * 0.8, pan, 0.95, 0.022);
        break;
      }
    }
  }

  // === UNIQUE PER-CHARACTER & CHIMERA AUDIO SIGNATURES (100% NATURAL FOLEY) ===
  private playCharacterAttackSignature(charKey: string, intensity = 1.0, pan = 0) {
    const jitter = 0.94 + Math.random() * 0.12;

    switch (charKey) {
      case 'volt_fenrir': {
        // Deep wolf chest snarl + lightning claw crackle + heavy pounce bite
        this.playFilteredNoise({
          duration: 0.13,
          filterType: 'bandpass',
          startFreq: 210 * jitter,
          endFreq: 95,
          q: 2.1,
          gainVal: 0.15 * intensity,
          attack: 0.008,
          pan,
        });
        this.playFilteredNoise({
          duration: 0.075,
          filterType: 'highpass',
          startFreq: 2450 * jitter,
          endFreq: 920,
          q: 1.6,
          gainVal: 0.14 * intensity,
          delay: 0.02,
          attack: 0.002,
          pan,
          wet: 0.34,
        });
        this.playHeavyImpactFoley(intensity * 0.85, pan, 0.95, 0.018);
        break;
      }
      case 'volt_lynx': {
        // 3 razor-fast claw slashes + crisp static spark snaps
        [0, 0.042, 0.084].forEach((d, idx) => {
          this.playFilteredNoise({
            duration: 0.052,
            filterType: 'bandpass',
            startFreq: (2550 - idx * 240) * jitter,
            endFreq: 720,
            q: 1.7,
            gainVal: 0.135 * intensity,
            delay: d,
            attack: 0.002,
            pan: pan + (idx - 1) * 0.08,
          });
        });
        this.playHeavyImpactFoley(intensity * 0.65, pan, 0.72, 0.02);
        break;
      }
      case 'ash_drake': {
        // Deep draconic chest roar + roaring flame breath burst
        this.playFilteredNoise({
          duration: 0.18,
          filterType: 'bandpass',
          startFreq: 185 * jitter,
          endFreq: 88,
          q: 2.2,
          gainVal: 0.16 * intensity,
          attack: 0.012,
          pan,
          wet: 0.35,
        });
        this.playFilteredNoise({
          duration: 0.24,
          filterType: 'bandpass',
          startFreq: 210,
          endFreq: 1020,
          q: 1.0,
          gainVal: 0.18 * intensity,
          delay: 0.018,
          attack: 0.014,
          pan,
          wet: 0.38,
        });
        break;
      }
      case 'magma_hound': {
        // Heavy molten jaw snap + cinder growl hiss
        this.playHeavyImpactFoley(intensity * 0.88, pan, 1.0, 0.012);
        this.playFilteredNoise({
          duration: 0.14,
          filterType: 'bandpass',
          startFreq: 640 * jitter,
          endFreq: 210,
          q: 1.9,
          gainVal: 0.16 * intensity,
          delay: 0.015,
          attack: 0.005,
          pan,
        });
        break;
      }
      case 'pyro_imp': {
        // Quick sizzling flame dart ignition + snapping sparks
        [0, 0.055].forEach((d, idx) => {
          this.playFilteredNoise({
            duration: 0.065,
            filterType: 'bandpass',
            startFreq: (1720 - idx * 240) * jitter,
            endFreq: 560,
            q: 1.85,
            gainVal: 0.135 * intensity,
            delay: d,
            attack: 0.003,
            pan,
          });
        });
        this.playHeavyImpactFoley(intensity * 0.62, pan, 0.75, 0.02);
        break;
      }
      case 'basalt_golem': {
        this.playTone({
          freq: 76 * jitter,
          endFreq: 22,
          duration: 0.3,
          type: 'sine',
          gainVal: 0.22 * intensity,
          attack: 0.004,
          pan,
          wet: 0.42,
        });
        this.playFilteredNoise({
          duration: 0.24,
          filterType: 'lowpass',
          startFreq: 390,
          endFreq: 68,
          q: 1.2,
          gainVal: 0.195 * intensity,
          delay: 0.01,
          attack: 0.006,
          pan,
        });
        break;
      }
      case 'iron_boar': {
        // Heavy tusk gore crunch + earthen hoof stomp & armor scrape
        this.playHeavyImpactFoley(intensity * 1.12, pan, 1.22, 0.008);
        this.playFilteredNoise({
          duration: 0.13,
          filterType: 'bandpass',
          startFreq: 440 * jitter,
          endFreq: 120,
          q: 1.6,
          gainVal: 0.16 * intensity,
          delay: 0.015,
          attack: 0.004,
          pan,
        });
        this.playSteelClash(intensity * 0.48, pan, 0.02);
        break;
      }
      case 'clay_sentinel': {
        // Heavy terracotta mace air-whoosh + deep carved stone impact + earthen shield thud
        this.playFilteredNoise({
          duration: 0.1,
          filterType: 'bandpass',
          startFreq: 680 * jitter,
          endFreq: 240,
          q: 1.15,
          gainVal: 0.16 * intensity,
          attack: 0.004,
          pan,
        });
        this.playHeavyImpactFoley(intensity * 1.12, pan, 1.3, 0.02);
        this.playFilteredNoise({
          duration: 0.16,
          filterType: 'bandpass',
          startFreq: 860,
          endFreq: 185,
          q: 1.4,
          gainVal: 0.17 * intensity,
          delay: 0.025,
          attack: 0.003,
          pan,
          wet: 0.36,
        });
        break;
      }
      case 'crimson_cyclops': {
        this.playHeavyImpactFoley(intensity * 1.15, pan, 1.3, 0.012);
        this.playFilteredNoise({
          duration: 0.16,
          filterType: 'bandpass',
          startFreq: 520 * jitter,
          endFreq: 165,
          q: 1.2,
          gainVal: 0.15 * intensity,
          delay: 0.018,
          attack: 0.005,
          pan,
        });
        break;
      }
      case 'emerald_treant': {
        this.playFilteredNoise({
          duration: 0.14,
          filterType: 'bandpass',
          startFreq: 380 * jitter,
          endFreq: 150,
          q: 1.4,
          gainVal: 0.14 * intensity,
          attack: 0.006,
          pan,
        });
        this.playHeavyImpactFoley(intensity * 1.05, pan, 1.25, 0.02);
        break;
      }
      case 'coral_hydra': {
        [0, 0.04, 0.08].forEach((d) => {
          this.playFilteredNoise({
            duration: 0.09,
            filterType: 'bandpass',
            startFreq: 580 * jitter,
            endFreq: 1450,
            q: 1.7,
            gainVal: 0.12 * intensity,
            delay: d,
            attack: 0.005,
            pan,
          });
        });
        break;
      }
      case 'abyss_kraken': {
        this.playHeavyImpactFoley(intensity * 1.1, pan, 1.2, 0.012);
        this.playFilteredNoise({
          duration: 0.16,
          filterType: 'bandpass',
          startFreq: 980,
          endFreq: 280,
          q: 1.5,
          gainVal: 0.17 * intensity,
          delay: 0.018,
          attack: 0.004,
          pan,
        });
        break;
      }
      case 'tide_goblin': {
        this.playSteelClash(intensity * 0.72, pan, 0.012);
        this.playFilteredNoise({
          duration: 0.14,
          filterType: 'bandpass',
          startFreq: 480,
          endFreq: 1220,
          q: 1.3,
          gainVal: 0.125 * intensity,
          delay: 0.024,
          attack: 0.008,
          pan,
        });
        break;
      }
      case 'frost_phoenix': {
        this.playFilteredNoise({
          duration: 0.19,
          filterType: 'bandpass',
          startFreq: 1550 * jitter,
          endFreq: 540,
          q: 1.9,
          gainVal: 0.15 * intensity,
          attack: 0.008,
          pan,
          wet: 0.42,
        });
        this.playHeavyImpactFoley(intensity * 0.85, pan, 0.9, 0.02);
        break;
      }
      case 'crystal_tortoise': {
        this.playHeavyImpactFoley(intensity * 1.15, pan, 1.35, 0.008);
        this.playFilteredNoise({
          duration: 0.1,
          filterType: 'bandpass',
          startFreq: 1480 * jitter,
          endFreq: 720,
          q: 2.3,
          gainVal: 0.12 * intensity,
          delay: 0.02,
          attack: 0.002,
          pan,
        });
        break;
      }
      case 'solar_lion': {
        this.playHeavyImpactFoley(intensity * 1.05, pan, 1.1, 0.014);
        this.playSteelClash(intensity * 0.88, pan, 0.018);
        break;
      }
      case 'storm_valkyrie': {
        this.playSteelClash(intensity * 0.95, pan, 0.012);
        this.playHeavyImpactFoley(intensity * 0.88, pan, 0.9, 0.016);
        break;
      }
      case 'thunder_griffin': {
        this.playFilteredNoise({
          duration: 0.15,
          filterType: 'bandpass',
          startFreq: 1950 * jitter,
          endFreq: 460,
          q: 1.4,
          gainVal: 0.16 * intensity,
          attack: 0.004,
          pan,
        });
        this.playHeavyImpactFoley(intensity * 0.95, pan, 1.0, 0.02);
        break;
      }
      case 'obsidian_wraith': {
        this.playFilteredNoise({
          duration: 0.22,
          filterType: 'bandpass',
          startFreq: 980,
          endFreq: 220,
          q: 2.0,
          gainVal: 0.15 * intensity,
          attack: 0.01,
          pan,
          wet: 0.48,
        });
        this.playHeavyImpactFoley(intensity * 0.8, pan, 0.9, 0.018);
        break;
      }
      case 'eclipse_panther': {
        [0, 0.055].forEach((d, idx) => {
          this.playFilteredNoise({
            duration: 0.085,
            filterType: 'bandpass',
            startFreq: (1950 - idx * 240) * jitter,
            endFreq: 520,
            q: 1.7,
            gainVal: 0.15 * intensity,
            delay: d,
            attack: 0.003,
            pan,
          });
        });
        break;
      }
      case 'shadow_bat': {
        [0, 0.045, 0.09].forEach((d, idx) => {
          this.playFilteredNoise({
            duration: 0.055,
            filterType: 'bandpass',
            startFreq: (1600 - idx * 220) * jitter,
            endFreq: 680,
            q: 2.1,
            gainVal: 0.11 * intensity,
            delay: d,
            attack: 0.003,
            pan,
          });
        });
        break;
      }
      case 'venom_scorpion': {
        this.playFilteredNoise({
          duration: 0.14,
          filterType: 'bandpass',
          startFreq: 1850,
          endFreq: 580,
          q: 2.0,
          gainVal: 0.15 * intensity,
          attack: 0.003,
          pan,
        });
        this.playHeavyImpactFoley(intensity * 0.78, pan, 0.85, 0.018);
        break;
      }
      case 'plague_lich': {
        this.playFilteredNoise({
          duration: 0.24,
          filterType: 'bandpass',
          startFreq: 620,
          endFreq: 140,
          q: 1.9,
          gainVal: 0.14 * intensity,
          attack: 0.012,
          pan,
          wet: 0.48,
        });
        this.playHeavyImpactFoley(intensity * 0.82, pan, 0.95, 0.02);
        break;
      }
      case 'boss_titan_slag':
      case 'boss_leviathan':
      case 'boss_magmadon':
      case 'boss_dread_reaper':
      case 'boss_glacier_ymir':
      case 'boss_shadow_seraph':
      case 'boss_solar_wyrm':
      case 'boss_astral_overlord':
      case 'boss_celestial_kraken':
      case 'boss_eternal_primarch':
      case 'boss_obsidian_colossus':
      case 'boss_eclipse_empress':
      case 'boss_tempest_archon':
      case 'boss_genesis_chimera':
      case 'boss_chrono_warden':
      case 'boss_vermilion_behemoth':
      case 'boss_inferno_hydra':
      case 'boss_void_leviathan':
      case 'boss_star_sovereign':
      case 'boss_omega_chimera':
      case 'boss_chimera': {
        this.playHeavyImpactFoley(intensity * 1.24, pan, 1.5, 0.008);
        this.playSteelClash(intensity * 0.86, pan, 0.016);
        this.playFilteredNoise({
          duration: 0.24,
          filterType: 'lowpass',
          startFreq: 860,
          endFreq: 135,
          q: 1.2,
          gainVal: 0.18 * intensity,
          delay: 0.018,
          attack: 0.006,
          pan,
          wet: 0.45,
        });
        break;
      }
      case 'volt_serpent': {
        this.playFilteredNoise({
          duration: 0.14,
          filterType: 'bandpass',
          startFreq: 2150,
          endFreq: 680,
          q: 2.0,
          gainVal: 0.15 * intensity,
          attack: 0.003,
          pan,
        });
        this.playHeavyImpactFoley(intensity * 0.82, pan, 0.88, 0.015);
        break;
      }
      case 'pyro_valkyr': {
        this.playSteelClash(intensity * 0.98, pan, 0.012);
        this.playHeavyImpactFoley(intensity * 1.0, pan, 1.05, 0.016);
        break;
      }
    }
  }

  playCombatAction(
    style: AttackAnimStyle,
    element: ElementType,
    isSkill: boolean,
    isCrit: boolean,
    templateKey?: string,
    chimeraFormId?: string
  ) {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (!isSkill && !isCrit && nowMs - this.lastCombatSfxAt < 65) {
      return;
    }
    this.lastCombatSfxAt = nowMs;
    const pan = (Math.random() - 0.5) * 0.34;

    // Grounded armor plate / body-blow thud on every battlefield strike
    this.playHeavyImpactFoley(isSkill ? 1.05 : 0.78, pan, isSkill ? 1.15 : 0.92, 0.008);

    const styleStrength = isSkill ? 1.0 : 0.86;
    const elemStrength = isSkill ? 1.06 : 0.54;
    this.playWeaponStyleLayer(style, styleStrength, pan);
    this.playElementLayer(element, elemStrength, pan);

    const chimeraDef = chimeraFormId ? resolveChimeraById(chimeraFormId) : null;
    if (chimeraDef) {
      this.playCharacterAttackSignature(chimeraDef.baseKey, isSkill ? 0.82 : 0.68, pan);
      this.playCharacterAttackSignature(chimeraDef.donorKey, isSkill ? 0.42 : 0.32, pan);
    } else if (templateKey) {
      this.playCharacterAttackSignature(templateKey, isSkill ? 0.88 : 0.7, pan);
    }

    if (isSkill && nowMs - this.lastSkillSfxAt > 140) {
      this.lastSkillSfxAt = nowMs;
      this.playMagicSurge(element, 1.04, pan);
    }

    if (isCrit) {
      // Devastating armored bone-cracking crit impact + steel snap
      this.playHeavyImpactFoley(1.22, pan, 1.38, 0.01);
      this.playSteelClash(1.08, pan, 0.012);
    }
  }

  playSkillImpact(element: ElementType, isCrit: boolean) {
    this.playElementLayer(element, isCrit ? 1.18 : 0.94, 0);
    if (isCrit) {
      this.playHeavyImpactFoley(1.12, 0, 1.25, 0.01);
    }
  }

  playHealShield(kind: 'heal' | 'shield' | 'buff' = 'heal') {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (kind === 'heal') {
      // Warm restorative sanctuary mist + soft harmonic breath (no plinky bell dings)
      this.playFilteredNoise({
        duration: 0.34,
        filterType: 'bandpass',
        startFreq: 420,
        endFreq: 1380,
        q: 1.75,
        gainVal: 0.085,
        attack: 0.05,
        wet: 0.56,
      });
      this.playBowedVoice({
        bus: 'sfx',
        time: now,
        freq: N.D4,
        duration: 0.38,
        gainVal: 0.056,
        attack: 0.065,
        filterFreq: 1080,
        pan: -0.14,
        wet: 0.58,
      });
      this.playBowedVoice({
        bus: 'sfx',
        time: now + 0.035,
        freq: N.A4,
        duration: 0.4,
        gainVal: 0.048,
        attack: 0.07,
        filterFreq: 1180,
        pan: 0.14,
        wet: 0.58,
      });
    } else {
      // Monumental Bronze Bastion Shield Lock + Arcane Barrier Resonance (no horn honk)
      this.playHeavyImpactFoley(0.95, 0, 1.15, 0.004);
      this.playSteelClash(0.76, 0, 0.01);
      this.playBowedVoice({
        bus: 'sfx',
        time: now + 0.02,
        freq: N.D3,
        duration: 0.28,
        gainVal: 0.06,
        attack: 0.025,
        filterFreq: 860,
        wet: 0.48,
      });
    }
  }

  playShardDrop() {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastShardAt < 80) return;
    this.lastShardAt = nowMs;
    // Soft stone/relic pouch catch + warm crystalline dust shimmer (no combat "ding-ding")
    this.playFilteredNoise({
      duration: 0.065,
      filterType: 'lowpass',
      startFreq: 380,
      endFreq: 145,
      q: 1.2,
      gainVal: 0.068,
      attack: 0.003,
      wet: 0.3,
    });
    this.playFilteredNoise({
      duration: 0.14,
      filterType: 'bandpass',
      startFreq: 1120,
      endFreq: 1840,
      q: 2.2,
      gainVal: 0.048,
      delay: 0.025,
      attack: 0.012,
      wet: 0.45,
    });
  }

  // === TACTILE CARVED-STONE, PARCHMENT & BRONZE CITADEL UI AUDIO ===
  playUiClick() {
    // Tactile carved basalt & bronze latch click (zero plastic sine chirp)
    this.playTone({
      freq: 270,
      endFreq: 118,
      duration: 0.042,
      type: 'triangle',
      gainVal: 0.058,
      attack: 0.002,
      lowpassFreq: 950,
      wet: 0.18,
    });
    this.playFilteredNoise({
      duration: 0.022,
      filterType: 'bandpass',
      startFreq: 1450,
      endFreq: 780,
      q: 2.0,
      gainVal: 0.036,
      attack: 0.001,
      wet: 0.12,
    });
  }

  playStageSelect() {
    if (!this.enabled) return;
    // Brass astrolabe compass pin lock + parchment map snap
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone({
      freq: 220,
      endFreq: 95,
      duration: 0.065,
      type: 'triangle',
      gainVal: 0.085,
      attack: 0.003,
      lowpassFreq: 850,
    });
    this.playPluck({
      bus: 'sfx',
      time: now + 0.015,
      freq: N.D5,
      duration: 0.24,
      gainVal: 0.075,
      brightness: 1650,
      wet: 0.45,
    });
    this.playFilteredNoise({
      duration: 0.075,
      filterType: 'bandpass',
      startFreq: 1350,
      endFreq: 680,
      q: 1.5,
      gainVal: 0.048,
      attack: 0.006,
    });
  }

  playSectionEnter(section: GameSoundSection) {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    switch (section) {
      case 'title':
      case 'hub': {
        // Citadel iron courtyard gate thud + warm oud fifth
        this.playTone({ freq: 145, endFreq: 56, duration: 0.18, type: 'triangle', gainVal: 0.1, attack: 0.005, lowpassFreq: 480 });
        this.playPluck({ bus: 'sfx', time: now + 0.025, freq: N.D4, duration: 0.38, gainVal: 0.075, brightness: 1600, wet: 0.55 });
        this.playPluck({ bus: 'sfx', time: now + 0.075, freq: N.A4, duration: 0.44, gainVal: 0.07, brightness: 1800, wet: 0.55 });
        break;
      }
      case 'battle': {
        // Epic Taiko boom + Damascus blade steel draw + Karna war-horn
        this.playTone({ freq: 92, endFreq: 32, duration: 0.3, type: 'sine', gainVal: 0.18, attack: 0.005, wet: 0.4 });
        this.playFilteredNoise({
          duration: 0.21,
          filterType: 'bandpass',
          startFreq: 1150,
          endFreq: 2700,
          q: 2.5,
          gainVal: 0.12,
          delay: 0.02,
          attack: 0.008,
          wet: 0.35,
        });
        this.playWarHorn({
          bus: 'sfx',
          time: now + 0.045,
          freq: N.D3,
          endFreq: N.A3,
          duration: 0.34,
          gainVal: 0.095,
        });
        break;
      }
      case 'lab':
      case 'summon': {
        // Bubbling alembic swirl + glowing chimera alchemy santur triad
        this.playFilteredNoise({
          duration: 0.24,
          filterType: 'bandpass',
          startFreq: 360,
          endFreq: 2150,
          q: 2.6,
          gainVal: 0.075,
          attack: 0.03,
          wet: 0.5,
        });
        [N.D4, N.A4, N.E5, N.G5].forEach((f, idx) => {
          this.playPluck({
            bus: 'sfx',
            time: now + idx * 0.045,
            freq: f,
            duration: 0.36,
            gainVal: 0.068,
            brightness: 2600,
            wet: 0.62,
          });
        });
        break;
      }
      case 'skills': {
        // Ancient leather rune-tome opening + mystic fifth chime
        this.playFilteredNoise({
          duration: 0.15,
          filterType: 'bandpass',
          startFreq: 760,
          endFreq: 2250,
          q: 1.9,
          gainVal: 0.065,
          attack: 0.015,
          wet: 0.45,
        });
        [N.D4, N.F4, N.A4, N.D5].forEach((f, idx) => {
          this.playPluck({
            bus: 'sfx',
            time: now + idx * 0.04,
            freq: f,
            duration: 0.34,
            gainVal: 0.065,
            brightness: 2100,
            wet: 0.55,
          });
        });
        break;
      }
      case 'barracks': {
        // Heavy pauldron armor clink + crisp stone boot stomp
        this.playTone({ freq: 116, endFreq: 48, duration: 0.15, type: 'triangle', gainVal: 0.12, attack: 0.004, lowpassFreq: 440 });
        this.playFilteredNoise({
          duration: 0.08,
          filterType: 'bandpass',
          startFreq: 1650,
          endFreq: 740,
          q: 2.2,
          gainVal: 0.08,
          delay: 0.028,
          attack: 0.003,
        });
        this.playTone({ freq: 392, endFreq: 523.25, duration: 0.18, type: 'triangle', gainVal: 0.048, delay: 0.065, attack: 0.01, lowpassFreq: 1100 });
        break;
      }
      case 'heroes': {
        // Silk banner unfurl + noble hero gallery arpeggio
        this.playFilteredNoise({
          duration: 0.15,
          filterType: 'bandpass',
          startFreq: 850,
          endFreq: 1950,
          q: 1.3,
          gainVal: 0.075,
          attack: 0.012,
        });
        [N.A3, N.D4, N.A4, N.D5].forEach((f, idx) => {
          this.playPluck({
            bus: 'sfx',
            time: now + 0.025 + idx * 0.042,
            freq: f,
            duration: 0.34,
            gainVal: 0.065,
            brightness: 1900,
            wet: 0.52,
          });
        });
        break;
      }
      case 'store': {
        // Velvet coin pouch + bronze vault latch + treasure glint
        this.playTone({ freq: 210, endFreq: 95, duration: 0.06, type: 'triangle', gainVal: 0.075, attack: 0.003, lowpassFreq: 800 });
        [N.G4, N.C5, N.E5].forEach((f, idx) => {
          this.playPluck({
            bus: 'sfx',
            time: now + 0.03 + idx * 0.042,
            freq: f,
            duration: 0.28,
            gainVal: 0.062,
            brightness: 2100,
            wet: 0.48,
          });
        });
        break;
      }
      case 'mine': {
        // Pickaxe ore strike + deep cavern echo + gold nugget shimmer
        this.playSteelClash(0.9, -0.1, 0.004);
        this.playTone({ freq: 118, endFreq: 42, duration: 0.22, type: 'triangle', gainVal: 0.14, attack: 0.004, lowpassFreq: 520, wet: 0.52 });
        [N.E4, N.B4, N.E5, N.G5].forEach((f, idx) => {
          this.playPluck({
            bus: 'sfx',
            time: now + 0.045 + idx * 0.048,
            freq: f,
            duration: 0.36,
            gainVal: 0.068,
            brightness: 2450,
            wet: 0.58,
          });
        });
        break;
      }
      case 'guild':
      case 'online_pvp': {
        // Arena challenge horn + crossed blades
        this.playWarHorn({
          bus: 'sfx',
          time: now,
          freq: N.D3,
          endFreq: N.A3,
          duration: 0.3,
          gainVal: 0.085,
        });
        this.playFilteredNoise({
          duration: 0.12,
          filterType: 'bandpass',
          startFreq: 2100,
          endFreq: 900,
          q: 2.4,
          gainVal: 0.08,
          delay: 0.05,
          attack: 0.004,
        });
        break;
      }
      case 'admin': {
        // Seal stamp thud + mechanical dial click
        this.playTone({ freq: 520, endFreq: 260, duration: 0.06, type: 'triangle', gainVal: 0.055, attack: 0.003, lowpassFreq: 1200 });
        this.playTone({ freq: 780, endFreq: 480, duration: 0.07, type: 'triangle', gainVal: 0.045, delay: 0.04, attack: 0.003, lowpassFreq: 1400 });
        break;
      }
    }
  }

  playStartGame() {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Deep Citadel Gate Rumble + War Horn + Royal D-Major Crown Arpeggio
    this.playTone({ freq: 88, endFreq: 34, duration: 0.38, type: 'sine', gainVal: 0.17, attack: 0.006, wet: 0.5 });
    this.playWarHorn({ bus: 'sfx', time: now + 0.02, freq: N.D3, endFreq: N.A3, duration: 0.45, gainVal: 0.095 });
    [N.D4, N.Fs4, N.A4, N.D5, N.A5].forEach((f, idx) => {
      this.playPluck({
        bus: 'sfx',
        time: now + 0.06 + idx * 0.06,
        freq: f,
        duration: 0.55,
        gainVal: 0.085,
        brightness: 2400,
        pan: (idx - 2) * 0.15,
        wet: 0.62,
      });
    });
  }

  playSquadPlace() {
    // Heavy stone pedestal slot lock + subtle armor settle
    this.playTone({ freq: 142, endFreq: 48, duration: 0.14, type: 'triangle', gainVal: 0.125, attack: 0.003, lowpassFreq: 520, wet: 0.35 });
    this.playTone({ freq: 440, endFreq: 330, duration: 0.09, type: 'triangle', gainVal: 0.048, delay: 0.025, attack: 0.004, lowpassFreq: 1050 });
  }

  playHeroLevelUp() {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Heroic Anvil Strike + Rising D-Major/Lydian Ascension
    this.playTone({ freq: 110, endFreq: 45, duration: 0.16, type: 'triangle', gainVal: 0.12, attack: 0.003, lowpassFreq: 460 });
    [N.D4, N.Fs4, N.A4, N.D5, N.Fs5].forEach((f, idx) => {
      this.playPluck({
        bus: 'sfx',
        time: now + idx * 0.048,
        freq: f,
        duration: 0.4,
        gainVal: 0.082,
        brightness: 2500,
        pan: (idx - 2) * 0.12,
        wet: 0.55,
      });
    });
  }

  playChestOpen(tier: 'chest-bronze' | 'chest-gold' | 'chest-mythic') {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Iron latch snap + wooden chest creak
    this.playTone({ freq: 185, endFreq: 86, duration: 0.09, type: 'triangle', gainVal: 0.1, attack: 0.004, lowpassFreq: 620 });
    this.playFilteredNoise({
      duration: 0.17,
      filterType: 'bandpass',
      startFreq: 300,
      endFreq: 780,
      q: 2.0,
      gainVal: 0.105,
      delay: 0.055,
      attack: 0.02,
      wet: 0.42,
    });

    const notes =
      tier === 'chest-mythic'
        ? [N.D4, N.Fs4, N.A4, N.D5, N.Fs5, N.A5]
        : tier === 'chest-gold'
        ? [N.D4, N.Fs4, N.A4, N.D5]
        : [N.D4, N.F4, N.A4];

    if (tier === 'chest-mythic') {
      this.playTone({ freq: 82, endFreq: 32, duration: 0.34, type: 'sine', gainVal: 0.16, delay: 0.12, attack: 0.006, wet: 0.5 });
      this.playWarHorn({ bus: 'sfx', time: now + 0.15, freq: N.D3, endFreq: N.A3, duration: 0.48, gainVal: 0.09 });
    }

    notes.forEach((f, idx) => {
      this.playPluck({
        bus: 'sfx',
        time: now + 0.14 + idx * 0.06,
        freq: f,
        duration: tier === 'chest-mythic' ? 0.58 : 0.38,
        gainVal: tier === 'chest-mythic' ? 0.095 : 0.075,
        brightness: 2600,
        pan: (idx - notes.length / 2) * 0.14,
        wet: 0.62,
      });
    });
  }

  playStoreBundle() {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [N.G4, N.C5, N.E5, N.G5].forEach((f, idx) => {
      this.playPluck({
        bus: 'sfx',
        time: now + idx * 0.048,
        freq: f,
        duration: 0.32,
        gainVal: 0.072,
        brightness: 2200,
        wet: 0.48,
      });
    });
  }

  playQuestClaim() {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [N.D4, N.Fs4, N.A4, N.D5].forEach((f, idx) => {
      this.playPluck({
        bus: 'sfx',
        time: now + idx * 0.05,
        freq: f,
        duration: 0.36,
        gainVal: 0.078,
        brightness: 2100,
        wet: 0.55,
      });
    });
  }

  playFusionSuccess() {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Swirling Chimera Vortex -> Deep Resonance Boom -> Ethereal Rebirth Chord
    this.playFilteredNoise({
      duration: 0.4,
      filterType: 'bandpass',
      startFreq: 240,
      endFreq: 2200,
      q: 2.2,
      gainVal: 0.14,
      attack: 0.04,
      wet: 0.55,
    });
    this.playTone({ freq: 86, endFreq: 34, duration: 0.36, type: 'sine', gainVal: 0.18, delay: 0.25, attack: 0.006, wet: 0.5 });
    this.playBowedVoice({ bus: 'sfx', time: now + 0.04, freq: N.D3, duration: 0.55, gainVal: 0.085, attack: 0.1, filterFreq: 1100 });
    [N.D4, N.A4, N.D5, N.Fs5].forEach((f, idx) => {
      this.playPluck({
        bus: 'sfx',
        time: now + 0.25 + idx * 0.055,
        freq: f,
        duration: 0.65,
        gainVal: 0.09,
        brightness: 2600,
        pan: (idx - 1.5) * 0.18,
        wet: 0.65,
      });
    });
  }

  playVictory() {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Double War Taiko + Soaring Citadel Fanfare
    this.playTone({ freq: 96, endFreq: 38, duration: 0.24, type: 'sine', gainVal: 0.15, attack: 0.005, wet: 0.45 });
    this.playTone({ freq: 108, endFreq: 42, duration: 0.28, type: 'sine', gainVal: 0.16, delay: 0.18, attack: 0.005, wet: 0.45 });
    this.playWarHorn({ bus: 'sfx', time: now + 0.04, freq: N.D3, endFreq: N.A3, duration: 0.52, gainVal: 0.095 });
    [N.D4, N.Fs4, N.A4, N.D5, N.Fs5].forEach((f, idx) => {
      this.playPluck({
        bus: 'sfx',
        time: now + 0.05 + idx * 0.085,
        freq: f,
        duration: 0.55,
        gainVal: 0.095,
        brightness: 2500,
        pan: (idx - 2) * 0.14,
        wet: 0.62,
      });
    });
  }

  playDefeat() {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Heavy somber drum + descending dark cello lament
    this.playTone({ freq: 82, endFreq: 28, duration: 0.35, type: 'sine', gainVal: 0.14, attack: 0.008, wet: 0.5 });
    [N.F4, N.D4, N.Bb3, N.A3].forEach((f, idx) => {
      this.playBowedVoice({
        bus: 'sfx',
        time: now + idx * 0.16,
        freq: f,
        duration: 0.45,
        gainVal: 0.075,
        attack: 0.04,
        filterFreq: 860,
        wet: 0.6,
      });
    });
  }
}

export const soundFx = new SoundEngine();
