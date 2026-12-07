import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { clampVolume, DEFAULT_VOLUME, PLAYLIST, type TrackItem } from '@data/playlist';
import {
  computeBandsFromBins,
  computeFallbackEnergy,
  EQUALIZER_BAND_COUNT,
  formatDuration,
  resolveNextTrackIndex,
  safeReadStoredVolume,
  safeWriteStoredVolume,
  SkyAudioEngine,
  VOLUME_STORAGE_KEY,
} from '@lib/audio/engine';

describe('playlist & audio pure helpers', () => {
  it('defines a valid non-empty PLAYLIST with unique IDs, valid BPM, and required fields', () => {
    expect(PLAYLIST.length).toBeGreaterThanOrEqual(3);

    const ids = new Set<string>();
    for (const track of PLAYLIST) {
      expect(track.id.trim().length).toBeGreaterThan(0);
      expect(track.title.trim().length).toBeGreaterThan(0);
      expect(track.subtitle.trim().length).toBeGreaterThan(0);
      expect(track.bpm).toBeGreaterThanOrEqual(40);
      expect(track.bpm).toBeLessThanOrEqual(220);
      expect(track.durationSec).toBeGreaterThan(0);
      expect(['synth', 'file']).toContain(track.mode);
      if (track.mode === 'synth') {
        expect(track.synthPreset).toBeDefined();
      }
      if (track.mode === 'file') {
        expect(track.src).toBeDefined();
        const diskPath = resolve(process.cwd(), 'public', track.src!.replace(/^\//, ''));
        expect(existsSync(diskPath), `Missing audio asset: ${diskPath}`).toBe(true);
      }
      ids.add(track.id);
    }

    expect(ids.size).toBe(PLAYLIST.length);
  });

  it('clamps volume safely into [0, 1] and handles non-finite inputs', () => {
    expect(clampVolume(-0.5)).toBe(0);
    expect(clampVolume(0)).toBe(0);
    expect(clampVolume(0.42)).toBe(0.42);
    expect(clampVolume(1)).toBe(1);
    expect(clampVolume(1.8)).toBe(1);
    expect(clampVolume(Number.NaN, 0.35)).toBe(0.35);
    expect(clampVolume(Number.POSITIVE_INFINITY, 2)).toBe(1);
    expect(clampVolume(Number.NEGATIVE_INFINITY, -1)).toBe(0);
  });

  it('normalizes FFT bins and fallback energy into bounded [0, 1] bands', () => {
    const empty = computeBandsFromBins([], EQUALIZER_BAND_COUNT);
    expect(empty.level).toBe(0);
    expect(empty.bands).toEqual([0, 0, 0, 0, 0, 0]);

    const bins = new Uint8Array([255, 255, 128, 128, 64, 64, 0, 0, 255, 255, 0, 0]);
    const computed = computeBandsFromBins(bins, 6);
    expect(computed.bands).toHaveLength(6);
    expect(computed.level).toBeGreaterThan(0);
    expect(computed.level).toBeLessThanOrEqual(1);
    for (const band of computed.bands) {
      expect(band).toBeGreaterThanOrEqual(0);
      expect(band).toBeLessThanOrEqual(1);
    }

    const fallback = computeFallbackEnergy(4.5, 84, 6);
    expect(fallback.bands).toHaveLength(6);
    expect(fallback.level).toBeGreaterThan(0);
    expect(fallback.level).toBeLessThanOrEqual(1);
    for (const band of fallback.bands) {
      expect(band).toBeGreaterThanOrEqual(0.12);
      expect(band).toBeLessThanOrEqual(1);
    }
  });

  it('resolves playlist wrap-around indices and formats MM:SS durations safely', () => {
    expect(resolveNextTrackIndex(0, 3, 1)).toBe(1);
    expect(resolveNextTrackIndex(2, 3, 1)).toBe(0);
    expect(resolveNextTrackIndex(0, 3, -1)).toBe(2);
    expect(resolveNextTrackIndex(1, 3, -1)).toBe(0);
    expect(resolveNextTrackIndex(0, 0, 1)).toBe(0);

    expect(formatDuration(0)).toBe('00:00');
    expect(formatDuration(-10)).toBe('00:00');
    expect(formatDuration(Number.NaN)).toBe('00:00');
    expect(formatDuration(65)).toBe('01:05');
    expect(formatDuration(180)).toBe('03:00');
  });

  it('safely reads and writes persisted volume in localStorage', () => {
    window.localStorage.removeItem(VOLUME_STORAGE_KEY);
    expect(safeReadStoredVolume()).toBe(DEFAULT_VOLUME);

    safeWriteStoredVolume(0.72);
    expect(safeReadStoredVolume()).toBeCloseTo(0.72, 3);

    window.localStorage.setItem(VOLUME_STORAGE_KEY, 'not-a-number');
    expect(safeReadStoredVolume()).toBe(DEFAULT_VOLUME);
  });
});

describe('SkyAudioEngine state transitions & fallbacks', () => {
  const originalAudioContext = (window as unknown as { AudioContext?: unknown }).AudioContext;
  const originalWebkitAudioContext = (window as unknown as { webkitAudioContext?: unknown })
    .webkitAudioContext;
  const originalAudio = globalThis.Audio;

  let activeEngine: SkyAudioEngine | null = null;

  afterEach(() => {
    activeEngine?.destroy();
    activeEngine = null;
    window.localStorage.removeItem(VOLUME_STORAGE_KEY);
    (window as unknown as { AudioContext?: unknown }).AudioContext = originalAudioContext;
    (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext =
      originalWebkitAudioContext;
    globalThis.Audio = originalAudio;
    vi.restoreAllMocks();
  });

  it('transitions idle -> playing -> paused cleanly even when AudioContext is unavailable', async () => {
    (window as unknown as { AudioContext?: unknown }).AudioContext = undefined;
    (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext = undefined;

    activeEngine = new SkyAudioEngine({ initialVolume: 0.4 });
    expect(activeEngine.getState().status).toBe('idle');
    expect(activeEngine.getState().isPlaying).toBe(false);
    expect(activeEngine.getState().track.title).toBe('01 // NUMB_NUMB');
    expect(activeEngine.getEnergy().level).toBe(0);

    await activeEngine.play();
    expect(activeEngine.getState().status).toBe('playing');
    expect(activeEngine.getState().isPlaying).toBe(true);
    expect(activeEngine.getEnergy().level).toBeGreaterThan(0);

    activeEngine.pause();
    expect(activeEngine.getState().status).toBe('paused');
    expect(activeEngine.getState().isPlaying).toBe(false);
    expect(activeEngine.getEnergy().level).toBe(0);

    await activeEngine.toggle();
    expect(activeEngine.getState().status).toBe('playing');
    await activeEngine.toggle();
    expect(activeEngine.getState().status).toBe('paused');
  });

  it('supports next(), prev(), and selectTrack() with wrap-around', async () => {
    (window as unknown as { AudioContext?: unknown }).AudioContext = undefined;
    activeEngine = new SkyAudioEngine();

    await activeEngine.next();
    expect(activeEngine.getState().track.id).toBe('ming-tian-wo-yao-li-kai');
    expect(activeEngine.getState().status).toBe('idle');

    await activeEngine.prev();
    expect(activeEngine.getState().track.id).toBe('numb-numb');

    await activeEngine.prev();
    expect(activeEngine.getState().track.id).toBe('soda-remix');

    await activeEngine.selectTrack('ming-tian-wo-yao-li-kai');
    expect(activeEngine.getState().track.id).toBe('ming-tian-wo-yao-li-kai');
    expect(activeEngine.getState().track.title).toBe('02 // MING_TIAN_LI_KAI');
    expect(activeEngine.getState().status).toBe('playing');

    await activeEngine.next();
    expect(activeEngine.getState().track.id).toBe('soda-remix');
    expect(activeEngine.getState().status).toBe('playing');

    // Unknown track ID must leave state untouched
    await activeEngine.selectTrack('non-existent-track');
    expect(activeEngine.getState().track.id).toBe('soda-remix');
  });

  it('clamps volume, unmutes when raising volume, toggles mute, and notifies subscribers', async () => {
    activeEngine = new SkyAudioEngine({ initialVolume: 0.3 });
    const listener = vi.fn();
    const unsubscribe = activeEngine.subscribe(listener);

    expect(listener).toHaveBeenCalledTimes(1);

    activeEngine.setVolume(2.5);
    expect(activeEngine.getState().volume).toBe(1);

    activeEngine.setVolume(-0.4);
    expect(activeEngine.getState().volume).toBe(0);

    activeEngine.setVolume(0.55);
    expect(activeEngine.getState().volume).toBe(0.55);

    activeEngine.toggleMute();
    expect(activeEngine.getState().muted).toBe(true);
    expect(activeEngine.getEnergy().level).toBe(0);

    // Raising volume above 0 automatically unmutes
    activeEngine.setVolume(0.65);
    expect(activeEngine.getState().muted).toBe(false);

    activeEngine.setBgSync(false);
    expect(activeEngine.getState().bgSync).toBe(false);

    const callsBeforeUnsub = listener.mock.calls.length;
    unsubscribe();
    activeEngine.toggleMute();
    expect(listener).toHaveBeenCalledTimes(callsBeforeUnsub);
  });

  it('falls back gracefully to synth when a file track is missing or fails to play', async () => {
    (window as unknown as { AudioContext?: unknown }).AudioContext = undefined;

    class FailingAudioMock {
      src = '';
      crossOrigin: string | null = null;
      preload = '';
      currentTime = 0;
      duration = Number.NaN;
      private attrs = new Map<string, string>();
      private listeners = new Map<string, Array<() => void>>();

      setAttribute(name: string, val: string) {
        this.attrs.set(name, val);
      }
      getAttribute(name: string) {
        return this.attrs.get(name) ?? null;
      }
      addEventListener(type: string, cb: () => void) {
        const list = this.listeners.get(type) ?? [];
        list.push(cb);
        this.listeners.set(type, list);
      }
      async play() {
        throw new Error('404 Not Found');
      }
      pause() {}
    }

    globalThis.Audio = FailingAudioMock as unknown as typeof Audio;

    const fileTracks: TrackItem[] = [
      {
        id: 'missing-mp3',
        title: '99 // MISSING_MP3',
        subtitle: 'Missing file fallback test',
        bpm: 80,
        mode: 'file',
        src: '/audio/does-not-exist.mp3',
        synthPreset: 'sky-drift',
        durationSec: 120,
      },
    ];

    activeEngine = new SkyAudioEngine({ tracks: fileTracks });
    await activeEngine.play();

    const state = activeEngine.getState();
    expect(state.status).toBe('playing');
    expect(state.usingSynthFallback).toBe(true);
    expect(window.__skyAudioEnergy?.().playing).toBe(true);
  });
});
