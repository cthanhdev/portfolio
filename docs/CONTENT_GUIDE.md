# Content Authoring & Maintenance Guide

All portfolio case studies, engineering lab notes, profile metadata, and stack entries are strictly typed using **Astro 5 Content Collections** (`src/content.config.ts`) and TypeScript data modules (`src/data/`). Invalid frontmatter or mismatched skill IDs fail immediately during `npm run typecheck`.

## 1. Adding a Project Case Study (`src/content/projects/`)

Create a new `.mdx` file under `src/content/projects/` (filename becomes the route slug `/projects/<filename>`).

### Required Frontmatter Schema

```yaml
---
title: "Your System Name"
code: "SYSTEM_05"                  # Must match /^SYSTEM_\d{2}$/
category: "Backend Systems"        # e.g. Backend Systems, Data Pipelines, Batch Analytics
status: "PRODUCTION"               # PRODUCTION | LAB | ENTERPRISE_NDA
summary: "Concise 1-2 sentence architectural summary (min 20 chars)."
metrics:
  - label: "P99 Latency"
    value: "12 ms"
    detail: "Optional measurement context"
stack:                             # Must use valid TechLogoId values from src/data/skills.ts
  - "java"
  - "spring-boot"
  - "postgresql"
topologyType: "gateway"            # gateway | stream | warehouse | nda-mesh
repoUrl: "https://github.com/cthanhdev/..." # Omit for NDA projects
isNda: false
year: "2026"
role: "Backend & Data Engineer"
featured: false
order: 5
---
```

### Creating an NDA Sanitized Case Study

Set `status: "ENTERPRISE_NDA"` and `isNda: true`, omit `repoUrl`, and provide `ndaOrganization` and `ndaNotice`:

```yaml
status: "ENTERPRISE_NDA"
isNda: true
topologyType: "nda-mesh"
ndaOrganization: "Partner Name (Sanitized under NDA)"
ndaNotice: "Source repositories and internal CIDR blocks are withheld under NDA."
```

When `isNda: true`, `/projects/[slug]` automatically renders the NDA Transparency Notice, hides external repository links, and exposes the `Request Live Technical Walkthrough →` CTA linking to `/contact?topic=walkthrough`.

## 2. Adding an Engineering Lab Note (`src/content/lab/`)

Create a new `.mdx` file under `src/content/lab/` (route `/lab/<filename>`).

```yaml
---
title: "Your Lab Note Title"
code: "LAB #05"                    # e.g. LAB #05, RFC #03, POSTMORTEM #02
category: "Experiments Lab"        # Experiments Lab | Architecture / RFC | Postmortems | Benchmarks
publishedAt: "2026-04-01"          # ISO date string (coerced to Date)
readTime: "7 min read"
summary: "Concise technical abstract (min 20 chars)."
stack:
  - "postgresql"
  - "docker"
asciiPreview: |
  [Input] ──> [Worker] ──> [Sink]
relatedProjectSlug: "spring-edge-gateway" # Optional slug from src/content/projects/
featured: false
benchmarks:
  - label: "Throughput"
    value: "12k RPS"
---
```

**Tip for Code Blocks:** Include a comment with the file path on the first line of fenced code blocks (e.g., `// src/main/...` or `# dags/...` or `-- migrations/...`) so the Sky-Tech code block header displays a clean file label alongside the `Copy Snippet` button.

## 3. Allowed Skill IDs (`TechLogoId`)

Every entry in `stack` for both `projects` and `lab` must match an ID defined in [skills.ts](file:///D:/02-Projects/cthanhdev-portfolio/src/data/skills.ts):

`java`, `spring-boot`, `spring-security`, `python`, `postgresql`, `sql`, `apache-kafka`, `apache-airflow`, `apache-spark`, `docker`, `github-actions`, `linux`.

To add a new technology slot:
1. Append the new ID to `TechLogoId` and `SKILLS` in `src/data/skills.ts`.
2. Add its full-color official brand SVG mapping inside `src/components/ui/TechLogo.astro` (using `simple-icons` or official multi-color brand vector paths—never monochrome).
3. Add the new ID to `skillIdSchema` in `src/content.config.ts`.

## 4. Updating Profile, Experience & Resume

- **Identity & Telemetry:** Edit `PROFILE` in [profile.ts](file:///D:/02-Projects/cthanhdev-portfolio/src/data/profile.ts) (single source of truth for name, HCMCOU education, email, social handles, KPIs, and engineering principles).
- **Timeline & Credentials:** Edit [experience.ts](file:///D:/02-Projects/cthanhdev-portfolio/src/data/experience.ts).
- **Resume / CV:** Update the `/resume` route or place a static PDF at `public/resume.pdf` and point `PROFILE.contact.resumeHref` to `/resume.pdf` if serving a downloadable binary file directly.

## 5. Adding Audio Tracks to Mini Music Console (`public/audio/` & `src/data/playlist.ts`)

The persistent `MiniMusicPlayer` ships with 3 zero-dependency **Web Audio API** ambient/lo-fi synth presets (`sky-drift`, `kafka-pulse`, `midnight-ops`) and also supports local `.mp3` / `.ogg` audio files:

1. Drop your audio file (e.g. `my-track.mp3` or `my-track.ogg`) into `public/audio/`.
2. Register a new `TrackItem` entry in `PLAYLIST` inside [playlist.ts](file:///D:/02-Projects/cthanhdev-portfolio/src/data/playlist.ts):

```ts
{
  id: 'custom-lofi',
  title: '04 // CUSTOM_LOFI',
  subtitle: 'Local MP3 · 80 BPM',
  bpm: 80,
  mode: 'file',
  src: '/audio/my-track.mp3',
  synthPreset: 'sky-drift', // Automatic fallback if the file is missing or fails to decode
  durationSec: 210,
},
```

- Keep `id` unique across `PLAYLIST` and `bpm` > 0 (used by the synth fallback and pulse timing).
- If a file path is missing or fails browser decoding, `SkyAudioEngine` gracefully falls back to the configured `synthPreset` so playback never crashes.

## 6. Pre-Publish Validation

Always run:

```powershell
npm run typecheck
npm run test
```

before committing new MDX articles to confirm schema compliance, zero broken `stack` IDs, and up-to-date search index validation.
