import { clampVolume, DEFAULT_VOLUME, PLAYLIST, type SynthPreset, type TrackItem } from '@data/playlist';

export type AudioPlaybackStatus = 'idle' | 'playing' | 'paused';

export interface AudioEnergySnapshot {
  level: number;
  bands: number[];
  playing: boolean;
  bgSync: boolean;
}

export interface AudioEngineState {
  status: AudioPlaybackStatus;
  isPlaying: boolean;
  track: TrackItem;
  trackIndex: number;
  elapsedSec: number;
  durationSec: number;
  progress: number;
  volume: number;
  muted: boolean;
  bgSync: boolean;
  usingSynthFallback: boolean;
}

export type AudioStateListener = (state: AudioEngineState) => void;

export const VOLUME_STORAGE_KEY = 'sky_audio_volume_v1';
export const EQUALIZER_BAND_COUNT = 6;

declare global {
  interface Window {
    __skyAudioEnergy?: () => AudioEnergySnapshot;
  }
}

interface SynthPresetConfig {
  chords: readonly (readonly number[])[];
  melodyPool: readonly number[];
  cutoffHz: number;
  padType: OscillatorType;
  pulseType: OscillatorType;
}

const SYNTH_PRESETS: Record<SynthPreset, SynthPresetConfig> = {
  'sky-drift': {
    // Cmaj9 -> Fmaj9 -> Am9 -> G6
    chords: [
      [130.81, 196.0, 246.94, 293.66],
      [174.61, 220.0, 261.63, 329.63],
      [220.0, 261.63, 329.63, 392.0],
      [196.0, 246.94, 293.66, 329.63],
    ],
    melodyPool: [523.25, 587.33, 659.25, 783.99, 880.0],
    cutoffHz: 760,
    padType: 'triangle',
    pulseType: 'sine',
  },
  'kafka-pulse': {
    // Dm9 -> Bbmaj7 -> Gm7 -> Asus4
    chords: [
      [146.83, 220.0, 261.63, 329.63],
      [116.54, 174.61, 220.0, 293.66],
      [196.0, 233.08, 293.66, 349.23],
      [110.0, 164.81, 220.0, 293.66],
    ],
    melodyPool: [440.0, 523.25, 587.33, 659.25, 698.46],
    cutoffHz: 880,
    padType: 'triangle',
    pulseType: 'triangle',
  },
  'midnight-ops': {
    // Em9 -> Cmaj9 -> Am7 -> Bm7
    chords: [
      [164.81, 246.94, 293.66, 369.99],
      [130.81, 196.0, 246.94, 293.66],
      [110.0, 164.81, 196.0, 261.63],
      [123.47, 185.0, 220.0, 293.66],
    ],
    melodyPool: [392.0, 493.88, 587.33, 659.25, 739.99],
    cutoffHz: 620,
    padType: 'sine',
    pulseType: 'sine',
  },
};

/**
 * Normalizes raw 0..255 FFT frequency bins into an overall energy level [0, 1]
 * and `bandCount` grouped equalizer bands [0, 1].
 */
export function computeBandsFromBins(
  bins: ArrayLike<number>,
  bandCount = EQUALIZER_BAND_COUNT,
): { level: number; bands: number[] } {
  const safeCount = Math.max(1, Math.floor(bandCount));
  const totalBins = bins?.length ?? 0;

  if (totalBins === 0) {
    return {
      level: 0,
      bands: Array.from({ length: safeCount }, () => 0),
    };
  }

  // Focus on lower/mid-frequency bins where ambient pad & lo-fi pulse energy lives.
  const usableBins = Math.max(safeCount, Math.min(totalBins, Math.ceil(totalBins * 0.75)));
  const bands: number[] = [];
  let sum = 0;

  for (let b = 0; b < safeCount; b++) {
    const start = Math.floor((b * usableBins) / safeCount);
    const end = Math.max(start + 1, Math.floor(((b + 1) * usableBins) / safeCount));
    let bucketSum = 0;
    let bucketCount = 0;

    for (let i = start; i < end && i < totalBins; i++) {
      const raw = Number(bins[i]);
      const clamped = Number.isFinite(raw) ? Math.min(255, Math.max(0, raw)) : 0;
      bucketSum += clamped / 255;
      bucketCount++;
    }

    const avg = bucketCount > 0 ? bucketSum / bucketCount : 0;
    const normalized = Math.min(1, Math.max(0, avg));
    bands.push(normalized);
    sum += normalized;
  }

  return {
    level: Math.min(1, Math.max(0, sum / safeCount)),
    bands,
  };
}

/**
 * Deterministic low-overhead pulse curve used as fallback energy when
 * Web Audio AnalyserNode is unavailable (e.g., SSR/unit test/headless audio).
 */
export function computeFallbackEnergy(
  elapsedSec: number,
  bpm: number,
  bandCount = EQUALIZER_BAND_COUNT,
): { level: number; bands: number[] } {
  const safeCount = Math.max(1, Math.floor(bandCount));
  const safeBpm = Number.isFinite(bpm) && bpm > 0 ? bpm : 76;
  const beatPhase = (elapsedSec * safeBpm) / 60;
  const bands: number[] = [];
  let total = 0;

  for (let i = 0; i < safeCount; i++) {
    const wave = 0.5 + 0.5 * Math.sin(beatPhase * Math.PI * (0.5 + i * 0.25) + i * 0.9);
    const val = Math.min(1, Math.max(0.12, 0.2 + wave * 0.55));
    bands.push(val);
    total += val;
  }

  return {
    level: Math.min(1, Math.max(0, total / safeCount)),
    bands,
  };
}

/**
 * Resolves the next or previous playlist index with safe wrap-around.
 */
export function resolveNextTrackIndex(
  currentIndex: number,
  total: number,
  direction: 1 | -1,
): number {
  if (total <= 0) return 0;
  const normalizedCurrent = ((Math.floor(currentIndex) % total) + total) % total;
  return (normalizedCurrent + direction + total) % total;
}

/**
 * Formats seconds into MM:SS with safe non-negative handling.
 */
export function formatDuration(seconds: number): string {
  const safe = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Safely reads persisted volume from localStorage, returning DEFAULT_VOLUME on failure.
 */
export function safeReadStoredVolume(storageKey = VOLUME_STORAGE_KEY): number {
  if (typeof window === 'undefined') return DEFAULT_VOLUME;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (raw === null || raw === '') return DEFAULT_VOLUME;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? clampVolume(parsed, DEFAULT_VOLUME) : DEFAULT_VOLUME;
  } catch {
    return DEFAULT_VOLUME;
  }
}

/**
 * Safely persists volume to localStorage.
 */
export function safeWriteStoredVolume(volume: number, storageKey = VOLUME_STORAGE_KEY): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(storageKey, clampVolume(volume, DEFAULT_VOLUME).toFixed(3));
  } catch {
    // Ignore private-browsing or quota errors.
  }
}

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

export interface SkyAudioEngineOptions {
  tracks?: readonly TrackItem[];
  initialVolume?: number;
}

export class SkyAudioEngine {
  private readonly tracks: readonly TrackItem[];
  private trackIndex = 0;
  private status: AudioPlaybackStatus = 'idle';
  private volume: number;
  private muted = false;
  private bgSync = true;
  private elapsedSec = 0;
  private usingSynthFallback = false;

  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqBuffer: Uint8Array<ArrayBuffer> | null = null;

  private audioEl: HTMLAudioElement | null = null;
  private mediaSourceMap = new WeakMap<HTMLAudioElement, MediaElementAudioSourceNode>();

  private synthIntervalId: number | null = null;
  private progressIntervalId: number | null = null;
  private synthStep = 0;
  private lastTickAtMs = 0;

  private listeners = new Set<AudioStateListener>();

  constructor(options: SkyAudioEngineOptions = {}) {
    this.tracks = options.tracks && options.tracks.length > 0 ? options.tracks : PLAYLIST;
    this.volume =
      options.initialVolume !== undefined
        ? clampVolume(options.initialVolume, DEFAULT_VOLUME)
        : safeReadStoredVolume();
    this.publishGlobalEnergyGetter();
  }

  private publishGlobalEnergyGetter(): void {
    if (typeof window !== 'undefined') {
      window.__skyAudioEnergy = () => this.getEnergy();
    }
  }

  private getCurrentTrack(): TrackItem {
    return this.tracks[this.trackIndex] ?? this.tracks[0];
  }

  private notify(): void {
    const snapshot = this.getState();
    this.listeners.forEach((cb) => {
      try {
        cb(snapshot);
      } catch {
        // Isolate subscriber errors so engine controls remain reliable.
      }
    });
  }

  /**
   * Lazily initializes AudioContext + MasterGain + AnalyserNode ONLY on user gesture.
   */
  private ensureAudioGraph(): boolean {
    if (this.ctx && this.masterGain && this.analyser) {
      return true;
    }

    const AudioCtx = getAudioContextConstructor();
    if (!AudioCtx) {
      return false;
    }

    try {
      const ctx = new AudioCtx();
      const masterGain = ctx.createGain();
      const analyser = ctx.createAnalyser();

      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.82;

      masterGain.gain.value = this.muted ? 0 : this.volume;
      masterGain.connect(analyser);
      analyser.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = masterGain;
      this.analyser = analyser;
      this.freqBuffer = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      return true;
    } catch {
      return false;
    }
  }

  private updateMasterGain(): void {
    if (!this.ctx || !this.masterGain) return;
    const target = this.muted ? 0 : this.volume;
    try {
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.03);
    } catch {
      this.masterGain.gain.value = target;
    }
  }

  private stopSynthScheduler(): void {
    if (this.synthIntervalId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.synthIntervalId);
      this.synthIntervalId = null;
    }
  }

  private stopProgressTicker(): void {
    if (this.progressIntervalId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.progressIntervalId);
      this.progressIntervalId = null;
    }
  }

  private stopFileElement(): void {
    if (this.audioEl) {
      try {
        this.audioEl.pause();
      } catch {
        // Ignore media pause errors.
      }
    }
  }

  private startProgressTicker(): void {
    this.stopProgressTicker();
    if (typeof window === 'undefined') return;

    this.lastTickAtMs = Date.now();
    this.progressIntervalId = window.setInterval(() => {
      if (this.status !== 'playing') return;

      const track = this.getCurrentTrack();
      if (this.audioEl && track.mode === 'file' && !this.usingSynthFallback) {
        const current = this.audioEl.currentTime;
        this.elapsedSec = Number.isFinite(current) ? current : this.elapsedSec;
      } else {
        const now = Date.now();
        const deltaSec = Math.max(0, (now - this.lastTickAtMs) / 1000);
        this.lastTickAtMs = now;
        this.elapsedSec += deltaSec;

        if (track.durationSec > 0 && this.elapsedSec >= track.durationSec) {
          void this.next();
          return;
        }
      }
      this.notify();
    }, 250);
  }

  private triggerSynthStep(presetKey: SynthPreset, beatSec: number): void {
    const ctx = this.ctx;
    const masterGain = this.masterGain;
    if (!ctx || !masterGain || this.status !== 'playing') return;

    const preset = SYNTH_PRESETS[presetKey] ?? SYNTH_PRESETS['sky-drift'];
    const now = ctx.currentTime;

    // Trigger warm chord pad every 4 beats
    if (this.synthStep % 4 === 0) {
      const chordIndex = Math.floor(this.synthStep / 4) % preset.chords.length;
      const chord = preset.chords[chordIndex];
      const padDuration = beatSec * 4.2;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(preset.cutoffHz, now);
      filter.Q.value = 0.7;

      const padGain = ctx.createGain();
      padGain.gain.setValueAtTime(0.0001, now);
      padGain.gain.linearRampToValueAtTime(0.12, now + Math.min(0.8, beatSec));
      padGain.gain.setValueAtTime(0.11, now + Math.max(0.8, padDuration - 1.1));
      padGain.gain.exponentialRampToValueAtTime(0.0001, now + padDuration);

      filter.connect(padGain);
      padGain.connect(masterGain);

      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        osc.type = preset.padType;
        osc.frequency.setValueAtTime(freq, now);
        // Subtle stereo/chorus warmth detune
        osc.detune.setValueAtTime((idx % 2 === 0 ? -4 : 4), now);
        osc.connect(filter);
        osc.start(now);
        osc.stop(now + padDuration + 0.05);
      });
    }

    // Trigger gentle bell/pulse note on select beats
    const shouldPulse =
      presetKey === 'kafka-pulse' ? this.synthStep % 1 === 0 : this.synthStep % 2 === 1;

    if (shouldPulse) {
      const noteFreq = preset.melodyPool[(this.synthStep * 2 + 1) % preset.melodyPool.length];
      const noteDuration = beatSec * 1.4;

      const noteFilter = ctx.createBiquadFilter();
      noteFilter.type = 'lowpass';
      noteFilter.frequency.setValueAtTime(preset.cutoffHz * 1.6, now);

      const noteGain = ctx.createGain();
      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(0.065, now + 0.04);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + noteDuration);

      const osc = ctx.createOscillator();
      osc.type = preset.pulseType;
      osc.frequency.setValueAtTime(noteFreq, now);

      osc.connect(noteFilter);
      noteFilter.connect(noteGain);
      noteGain.connect(masterGain);

      osc.start(now);
      osc.stop(now + noteDuration + 0.04);
    }

    this.synthStep++;
  }

  private startSynthScheduler(track: TrackItem): void {
    this.stopSynthScheduler();
    const preset: SynthPreset = track.synthPreset ?? 'sky-drift';
    const safeBpm = track.bpm > 0 ? track.bpm : 76;
    const beatSec = 60 / safeBpm;
    const stepMs = Math.max(250, Math.round(beatSec * 1000));

    this.triggerSynthStep(preset, beatSec);
    if (typeof window !== 'undefined') {
      this.synthIntervalId = window.setInterval(() => {
        if (this.status === 'playing') {
          this.triggerSynthStep(preset, beatSec);
        }
      }, stepMs);
    }
  }

  private ensureAudioElement(src: string): HTMLAudioElement | null {
    if (typeof Audio === 'undefined') return null;

    if (!this.audioEl) {
      this.audioEl = new Audio();
      this.audioEl.crossOrigin = 'anonymous';
      this.audioEl.preload = 'auto';

      this.audioEl.addEventListener('ended', () => {
        if (this.status === 'playing') {
          void this.next();
        }
      });

      this.audioEl.addEventListener('error', () => {
        if (this.status === 'playing' && !this.usingSynthFallback) {
          this.fallbackToSynthForCurrentTrack();
        }
      });
    }

    if (this.audioEl.getAttribute('data-track-src') !== src) {
      this.audioEl.src = src;
      this.audioEl.setAttribute('data-track-src', src);
      this.audioEl.currentTime = 0;
    }

    if (this.ctx && this.masterGain && !this.mediaSourceMap.has(this.audioEl)) {
      try {
        const source = this.ctx.createMediaElementSource(this.audioEl);
        source.connect(this.masterGain);
        this.mediaSourceMap.set(this.audioEl, source);
      } catch {
        // Fallback safely if media element routing fails.
      }
    }

    return this.audioEl;
  }

  private fallbackToSynthForCurrentTrack(): void {
    this.stopFileElement();
    this.usingSynthFallback = true;
    this.startSynthScheduler(this.getCurrentTrack());
    this.notify();
  }

  async play(): Promise<void> {
    this.publishGlobalEnergyGetter();
    const track = this.getCurrentTrack();
    this.status = 'playing';
    this.usingSynthFallback = false;

    const hasGraph = this.ensureAudioGraph();
    if (hasGraph && this.ctx && this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        // Continue state transition even if resume is restricted in headless env.
      }
    }

    this.updateMasterGain();
    this.stopSynthScheduler();

    if (track.mode === 'file' && track.src) {
      const el = this.ensureAudioElement(track.src);
      if (el) {
        try {
          el.currentTime = this.elapsedSec;
          await el.play();
          this.startProgressTicker();
          this.notify();
          return;
        } catch {
          // Missing file or decode failure -> seamless synth fallback
          this.fallbackToSynthForCurrentTrack();
          this.startProgressTicker();
          return;
        }
      } else {
        this.usingSynthFallback = true;
      }
    }

    if (hasGraph) {
      this.startSynthScheduler(track);
    }
    this.startProgressTicker();
    this.notify();
  }

  pause(): void {
    if (this.status !== 'playing') return;
    this.status = 'paused';
    this.stopSynthScheduler();
    this.stopProgressTicker();
    this.stopFileElement();
    this.notify();
  }

  async toggle(): Promise<void> {
    if (this.status === 'playing') {
      this.pause();
    } else {
      await this.play();
    }
  }

  async next(): Promise<void> {
    const nextIdx = resolveNextTrackIndex(this.trackIndex, this.tracks.length, 1);
    await this.selectTrackByIndex(nextIdx, this.status === 'playing');
  }

  async prev(): Promise<void> {
    const prevIdx = resolveNextTrackIndex(this.trackIndex, this.tracks.length, -1);
    await this.selectTrackByIndex(prevIdx, this.status === 'playing');
  }

  async selectTrack(id: string): Promise<void> {
    const index = this.tracks.findIndex((t) => t.id === id);
    if (index === -1) return;
    await this.selectTrackByIndex(index, true);
  }

  private async selectTrackByIndex(index: number, shouldPlay: boolean): Promise<void> {
    this.trackIndex = index;
    this.elapsedSec = 0;
    this.synthStep = 0;
    this.usingSynthFallback = false;
    this.stopSynthScheduler();
    this.stopFileElement();

    if (shouldPlay) {
      await this.play();
    } else {
      this.notify();
    }
  }

  setVolume(value: number): void {
    this.volume = clampVolume(value, this.volume);
    if (this.volume > 0 && this.muted) {
      this.muted = false;
    }
    safeWriteStoredVolume(this.volume);
    this.updateMasterGain();
    this.notify();
  }

  toggleMute(): void {
    this.muted = !this.muted;
    this.updateMasterGain();
    this.notify();
  }

  setBgSync(enabled: boolean): void {
    this.bgSync = Boolean(enabled);
    this.notify();
  }

  getState(): AudioEngineState {
    const track = this.getCurrentTrack();
    const durationSec =
      this.audioEl &&
      track.mode === 'file' &&
      !this.usingSynthFallback &&
      Number.isFinite(this.audioEl.duration) &&
      this.audioEl.duration > 0
        ? this.audioEl.duration
        : track.durationSec;

    const progress =
      durationSec > 0 ? Math.min(1, Math.max(0, this.elapsedSec / durationSec)) : 0;

    return {
      status: this.status,
      isPlaying: this.status === 'playing',
      track,
      trackIndex: this.trackIndex,
      elapsedSec: this.elapsedSec,
      durationSec,
      progress,
      volume: this.volume,
      muted: this.muted,
      bgSync: this.bgSync,
      usingSynthFallback: this.usingSynthFallback,
    };
  }

  getEnergy(): AudioEnergySnapshot {
    const playing = this.status === 'playing';
    if (!playing || this.muted || this.volume <= 0.001) {
      return {
        level: 0,
        bands: Array.from({ length: EQUALIZER_BAND_COUNT }, () => 0),
        playing,
        bgSync: this.bgSync,
      };
    }

    if (this.analyser && this.freqBuffer) {
      this.analyser.getByteFrequencyData(this.freqBuffer);
      const computed = computeBandsFromBins(this.freqBuffer, EQUALIZER_BAND_COUNT);
      if (computed.level > 0.01) {
        return {
          ...computed,
          playing,
          bgSync: this.bgSync,
        };
      }
    }

    const fallback = computeFallbackEnergy(
      this.elapsedSec,
      this.getCurrentTrack().bpm,
      EQUALIZER_BAND_COUNT,
    );
    return {
      ...fallback,
      playing,
      bgSync: this.bgSync,
    };
  }

  subscribe(cb: AudioStateListener): () => void {
    this.listeners.add(cb);
    cb(this.getState());
    return () => {
      this.listeners.delete(cb);
    };
  }

  destroy(): void {
    this.status = 'idle';
    this.stopSynthScheduler();
    this.stopProgressTicker();
    this.stopFileElement();
    if (this.ctx && typeof this.ctx.close === 'function') {
      void this.ctx.close().catch(() => {});
    }
    this.ctx = null;
    this.masterGain = null;
    this.analyser = null;
    this.freqBuffer = null;
    this.listeners.clear();
  }
}

export const skyAudioEngine = new SkyAudioEngine();
