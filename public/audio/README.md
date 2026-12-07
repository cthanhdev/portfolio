# Local Audio Tracks (`public/audio/`)

Drop `.mp3` or `.ogg` audio files into this directory to play real audio tracks in the persistent `MiniMusicPlayer` instead of (or alongside) the built-in Web Audio API Ambient/Lo-Fi synth tracks.

## Quick Setup

1. Copy your audio file here, for example:
   - `public/audio/sky-drift.mp3`
   - `public/audio/ambient-loop.ogg`
2. Open `src/data/playlist.ts` and add (or update) an entry in `PLAYLIST`:

```ts
{
  id: 'sky-drift-mp3',
  title: '04 // CUSTOM_LOFI',
  subtitle: 'Local MP3 · 80 BPM',
  bpm: 80,
  mode: 'file',
  src: '/audio/sky-drift.mp3',
  synthPreset: 'sky-drift', // Fallback synth preset if the file is missing or fails
  durationSec: 210,
}
```

## Notes

- Keep files lightweight (e.g., 128–192 kbps MP3 or OGG) so route transitions and playback stay snappy.
- If a file path is missing or fails to load, `SkyAudioEngine` automatically falls back to the track's `synthPreset` so playback never crashes.
- Audio never autoplays on initial page load; playback begins only after a user gesture (clicking Play).
