export type SynthPreset = 'sky-drift' | 'kafka-pulse' | 'midnight-ops';
export type TrackMode = 'synth' | 'file';

export interface TrackItem {
  id: string;
  title: string;
  subtitle: string;
  bpm: number;
  mode: TrackMode;
  src?: string;
  synthPreset?: SynthPreset;
  durationSec: number;
}

export const DEFAULT_VOLUME = 0.35;

/**
 * Clamps a numeric volume value safely into [0, 1].
 * Falls back to `fallback` when the input is NaN or non-finite.
 */
export function clampVolume(value: number, fallback = 0): number {
  if (!Number.isFinite(value)) {
    return Math.min(1, Math.max(0, Number.isFinite(fallback) ? fallback : 0));
  }
  return Math.min(1, Math.max(0, value));
}

export const PLAYLIST: readonly TrackItem[] = [
  {
    id: 'numb-numb',
    title: '01 // NUMB_NUMB',
    subtitle: 'TAK feat. Miku & Teto · Local MP3',
    bpm: 128,
    mode: 'file',
    src: '/audio/track-01-numb-numb.mp3',
    synthPreset: 'sky-drift',
    durationSec: 175,
  },
  {
    id: 'ming-tian-wo-yao-li-kai',
    title: '02 // MING_TIAN_LI_KAI',
    subtitle: 'Youzee Music · Local MP3',
    bpm: 92,
    mode: 'file',
    src: '/audio/track-02-ming-tian-wo-yao-li-kai.mp3',
    synthPreset: 'kafka-pulse',
    durationSec: 137,
  },
  {
    id: 'soda-remix',
    title: '03 // SODA_REMIX',
    subtitle: 'MCK (prod. Orio) · Local MP3',
    bpm: 112,
    mode: 'file',
    src: '/audio/track-03-soda-remix.mp3',
    synthPreset: 'midnight-ops',
    durationSec: 175,
  },
];
