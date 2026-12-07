# cthanhdev-portfolio — Sky-Tech Editorial Engineering Portfolio

Technical portfolio website for **Phi Cong Thanh (`cthanhdev`)**, Backend & Data Engineer at **Ho Chi Minh City Open University (HCMCOU)**, built with **Astro 5**, **Tailwind CSS v4**, **MDX Content Collections**, and **Anime.js v4** following the **Sky-Tech Editorial** design system.

## Key Capabilities

- **Sky-Tech Editorial Aesthetic:** Bright precision daylight theme (`#FFFFFF` / `#e5f4fb` / `#036F92` / `#048db7` / `#072A3A`), `24px` dot-matrix canvas, 2.5D offset backplate cards (`+6px X, +6px Y`), and WCAG AA+ contrast compliance.
- **Zero-Placeholder Personalization:** Single-source profile, skills, and experience telemetry (`src/data/profile.ts`, `src/data/skills.ts`, `src/data/experience.ts`) paired with full-color official brand SVG logos (`simple-icons` + multi-color vectors).
- **Choreographed Motion Engine (Anime.js v4):** One-time-per-session Intro Boot Gate & 2.5D Aperture reveal, scroll-drawn `1px` architectural schematics with animated data pulses, pointer-fine 2.5D tilt/spotlight, kinetic `splitText` headings, and strict `astro:before-swap` cleanup + `prefers-reduced-motion` support.
- **Persistent Interactive Background & Mini Music Console:** Global `transition:persist` `SkyBackground` combining Anime.js v4 topographic SVG contours with an interactive 2D Canvas mesh (Cursor Field, Click Telemetry Pulse, Scroll Velocity/Parallax, and Audio-Reactive Sync), paired with a persistent bottom-right `MiniMusicPlayer` powered by a hybrid Web Audio Synth + local MP3/OGG engine (`AnalyserNode` live equalizer).
- **MDX Case Studies & Engineering Lab:** Type-safe Astro 5 Content Collections (`src/content.config.ts`) supporting both Public and sanitized `ENTERPRISE_NDA` project case studies plus technical Lab notes with sticky TOC, reading progress bar, and copyable code blocks.
- **Interactive Global Shell & Telemetry States:** Floating glass Navbar + consistent Mobile Drawer across every route, `Cmd+K` Command Palette (`/search-index.json`), real-time Offline Cache Banner, and 4-state Contact Terminal (`POST /api/contact` with Zod validation).

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework & Routing** | Astro 5 (`output: 'static'`, `<ClientRouter />` View Transitions) |
| **Styling & Design Tokens** | Tailwind CSS v4 (`@tailwindcss/vite`, CSS `@theme`) |
| **Content Engine** | Astro Content Collections (`astro/loaders` `glob`) + `@astrojs/mdx` + Shiki (`github-light`) |
| **Motion & Micro-interactions** | `animejs` v4 (`createTimeline`, `svg.createDrawable`, `onScroll`, `splitText`, `createAnimatable`, `stagger`) |
| **Validation & API** | `zod` + `@astrojs/node` (`mode: 'standalone'`) on `POST /api/contact` |
| **Testing & A11y** | Vitest + `jsdom`, Playwright (`1440×900` & `390×844`), `@axe-core/playwright` |

## Quick Start

Requires **Node.js 20+** (verified on `v24.22.0` / `npm 11.19.1`).

```powershell
# 1. Install dependencies
npm install

# 2. Optional: configure environment variables for email relay
Copy-Item .env.example .env

# 3. Start local Astro dev server (http://localhost:4321)
npm run dev
```

## Available Scripts

| Script | Command | Purpose |
| :--- | :--- | :--- |
| `npm run dev` | `astro dev --port 4321` | Local development server with HMR |
| `npm run typecheck` | `astro check` | Strict TypeScript, Astro, and MDX schema verification |
| `npm run test` | `vitest run` | Unit and schema tests (`tests/unit/`) |
| `npm run test:watch` | `vitest` | Interactive Vitest watch mode |
| `npm run build` | `astro check && astro build` | Typecheck + production static & standalone Node adapter build |
| `npm run preview` | `astro preview --port 4321` | Serve built `dist/` bundle locally |
| `npm run test:e2e` | `playwright test` | E2E, responsive, motion, and Axe accessibility tests (`tests/e2e/`) |
| `npm run test:all` | `typecheck && test && build && test:e2e` | Full verification gate |

## Project Structure

```text
cthanhdev-portfolio/
├── docs/                       # Architecture, Design System, Motion, Content & Deployment guides
├── public/                     # Static assets (resume, icons, audio/ tracks, robots/favicon)
├── src/
│   ├── components/
│   │   ├── interactive/        # SkyBackground, MiniMusicPlayer, CmdKModal, IntroBootGate, OfflineBanner
│   │   ├── layout/             # Navbar (desktop + mobile drawer), Footer
│   │   └── ui/                 # Sky-Tech primitives (Button, Card25D, Chip, Alert, TechLogo, BorderBeam)
│   ├── content/
│   │   ├── projects/           # 4 MDX Architecture Case Studies (3 Public + 1 NDA Sanitized)
│   │   └── lab/                # 4 MDX Engineering Notes, Benchmarks, RFCs & Postmortems
│   ├── content.config.ts       # Astro 5 Content Collection loaders & Zod schemas
│   ├── data/                   # profile.ts, skills.ts (12 slots), experience.ts, playlist.ts
│   ├── layouts/                # BaseLayout.astro (semantic shell + View Transitions)
│   ├── lib/
│   │   ├── audio/              # Hybrid Web Audio Synth / HTMLAudio engine + AnalyserNode telemetry
│   │   ├── motion/             # Anime.js v4 MotionRegistry, background, boot-gate, schematics, interactions, primitives
│   │   └── validation/         # Shared Zod contact schema
│   ├── pages/                  # Routes: /, /about, /skills, /projects, /lab, /contact, /404, /500, /api/contact
│   └── styles/                 # tokens.css (@theme) & global.css (utilities & typography scale)
├── tests/
│   ├── unit/                   # Vitest schema, data, search-index, and motion-guard suites
│   └── e2e/                    # Playwright desktop/mobile navigation, filters, contact, and Axe A11y
├── astro.config.mjs
├── package.json
├── playwright.config.ts
├── tsconfig.json
└── vitest.config.ts
```

## Documentation Index

- [Architecture Overview](file:///D:/02-Projects/cthanhdev-portfolio/docs/ARCHITECTURE.md)
- [Sky-Tech Editorial Design System](file:///D:/02-Projects/cthanhdev-portfolio/docs/DESIGN_SYSTEM.md)
- [Anime.js v4 Motion Guide](file:///D:/02-Projects/cthanhdev-portfolio/docs/MOTION_GUIDE.md)
- [Content Authoring Guide](file:///D:/02-Projects/cthanhdev-portfolio/docs/CONTENT_GUIDE.md)
- [Deployment & Resend Relay Guide](file:///D:/02-Projects/cthanhdev-portfolio/docs/DEPLOYMENT.md)

## Contact & Author

- **Author:** Phi Cong Thanh (`cthanhdev`)
- **Affiliation:** Ho Chi Minh City Open University (HCMCOU)
- **Email:** `phicongthanh2007@gmail.com`
- **GitHub:** [github.com/cthanhdev](https://github.com/cthanhdev)
- **LinkedIn:** [linkedin.com/in/phicongthanh](https://www.linkedin.com/in/phicongthanh/)
