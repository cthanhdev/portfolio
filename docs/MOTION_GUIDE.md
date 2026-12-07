# Anime.js v4 Motion & Micro-Interaction Guide

Every motion sequence in `cthanhdev-portfolio` is driven by **Anime.js v4 (`animejs`)** through a centralized lifecycle engine under `src/lib/motion/`. Selective interactive patterns inspired by `magicuidesign/magicui` and `ibelick/motion-primitives` are implemented directly in Astro + Tailwind v4 + Anime.js v4 to avoid shipping a React runtime alongside static pages.

## Motion Lifecycle with Astro View Transitions

```mermaid
sequenceDiagram
    participant Router as Astro ClientRouter
    participant Registry as MotionRegistry (registry.ts)
    participant Anime as Anime.js v4 Instances
    participant Media as Accessibility MediaQueries

    Router->>Registry: astro:page-load
    Registry->>Media: Check prefers-reduced-motion & pointer:fine
    alt Reduced Motion = ON
        Registry-->>Router: Snap elements to final visible state (opacity: 1, no loops)
    else Reduced Motion = OFF
        Registry->>Anime: Run Boot Gate (only on "/" once per session)
        Registry->>Anime: Mount splitText, onScroll SVG draw & KPI counters
        Registry->>Anime: Mount pointer:fine 2.5D tilt, spotlight & magnetic CTAs
        Registry->>Anime: Track all handles + AbortController listeners
    end
    Router->>Registry: astro:before-swap
    Registry->>Anime: revert() / pause() all animations + abort() listeners
```

## Module Breakdown (`src/lib/motion/`)

| Module | Responsibility | Key Anime.js v4 APIs |
| :--- | :--- | :--- |
| `registry.ts` | Tracks active timelines, scroll observers, and `AbortController` events per route; runs `destroyAll()` on `astro:before-swap`. | Cleanup registry, `prefersReducedMotion()`, `supportsFinePointer()` |
| `boot-gate.ts` | Coordinates the `/` Intro Preloader (`000%` -> `100%` + concentric radar rings + terminal log stagger) -> 2.5D Aperture Reveal (`sessionStorage` gated). | `createTimeline`, `svg.createDrawable`, `stagger` |
| `schematics.ts` | Draws `1px` architectural SVG pipelines on scroll (`[data-schematic]`), animates `#048db7` data pulses, and counts up KPI metrics (`[data-counter]`). | `onScroll`, `svg.createDrawable`, `animate` |
| `background.ts` | Persistent global `SkyBackground` (`#sky-bg-layer`) controller: animates Z0 topographic SVG contours + radar rings, renders Z0.5 2D Canvas mesh & grid data streams, and handles Cursor Field, Click Telemetry Pulse, Scroll Velocity/Parallax, and Audio-Reactive Sync. | `svg.createDrawable`, `animate`, `requestAnimationFrame` |
| `interactions.ts` | 2.5D card tilt & backplate parallax (`[data-tilt-card]`), kinetic headings (`[data-split-heading]`), staggered bento grids, and Z3 pixel floaters. | `createAnimatable`, `splitText`, `stagger` |
| `primitives.ts` | Ported micro-interactions: Text Scramble (`[data-text-scramble]`), Magnetic CTAs (`[data-magnetic]`), Cerulean Spotlight (`[data-spotlight]`), and Sliding Filter Tabs (`[data-sliding-tabs]`). | `createAnimatable`, `animate` |

## Ecosystem Mapping (`animejs`, `magicui`, `motion-primitives`)

| Pattern | Source Inspiration | Implementation in `cthanhdev-portfolio` |
| :--- | :--- | :--- |
| **Core Timelines, SVG Draw, Scroll & SplitText** | `juliangarnier/anime` (v4) | Direct modular ESM imports from `animejs` inside `src/lib/motion/*` |
| **Animated Beam & Border Beam** | `magicuidesign/magicui` | SVG `1px` traveling data pulses in `schematics.ts` + CSS/SVG runner in `BorderBeam.astro` |
| **Number Ticker & Terminal Typing** | `magicuidesign/magicui` | `tabular-nums` counter tweening in `schematics.ts` + sequential boot/terminal logs in `boot-gate.ts` |
| **Text Scramble, Magnetic, Spotlight, Tilt, Sliding Tabs** | `ibelick/motion-primitives` | Implemented in `primitives.ts` & `interactions.ts`, managed by `MotionRegistry` |

## Persistent Interactive SkyBackground (`transition:persist`)

`SkyBackground.astro` (`#sky-bg-layer`, `transition:persist="sky-ambient-bg"`) mounts once at `z-0` inside `<body>` and stays alive across `<ClientRouter />` route swaps without resetting its animation loop:

- **Hybrid SVG + 2D Canvas Stack:**
  - **Z0 SVG Contours & Radar (`Anime.js v4`):** `1px` `#98cfe3` / `#048db7` topographic contour strokes (`svg.createDrawable` + continuous `strokeDashoffset` flow) and slow-rotating concentric radar rings (`rotate: '1turn'`).
  - **Z0.5 2D Canvas Mesh (`<canvas data-sky-canvas="true">`):** DPR-capped (`<= 2`) architectural node mesh with `ResizeObserver`, `1px` proximity links (`< 150px`), and `24px`-grid-aligned horizontal/vertical data-stream strokes.
- **Interactive Telemetry Effects:**
  - **Cursor Field (`pointer: fine` only):** `window` `pointermove` illuminates nearby dot-matrix points and draws subtle `#048db7` tethers within `140px` of the pointer (disabled on touch devices).
  - **Click Telemetry Pulse:** `document` `pointerdown` on non-interactive background areas (ignoring `a`, `button`, `input`, `textarea`, `select`, `label`, `[role="button"]`, `[data-music-player]`, `[data-cmdk-panel]`) emits an expanding `1px` cerulean radar ring (capped at 6 active pulses).
  - **Scroll Velocity & Parallax:** Passive `window` `scroll` listener gently accelerates canvas data streams based on scroll velocity and shifts the SVG contour layer (`translateY`) for subtle depth parallax.
  - **Audio-Reactive Sync:** When `MiniMusicPlayer` (`transition:persist="sky-audio-player"`) is playing with **BG Sync** enabled, `background.ts` reads normalized energy from `window.__skyAudioEnergy` to modulate stroke glow and node drift.
- **Lifecycle & Performance Guards:** Pauses the `requestAnimationFrame` loop whenever `document.hidden` is true (`visibilitychange`) and renders a clean static frame when `prefersReducedMotion()` is enabled.

## Intro Boot Gate Rules

- Mounts **only** on `/` (`src/pages/index.astro`).
- Automatically skipped if `sessionStorage.getItem('cthanhdev_boot_seen') === '1'`, if `?skip=1` is present, or when `prefers-reduced-motion: reduce` is enabled.
- Can be replayed at any time via `/?intro=1` or the *"Replay Intro Boot Gate"* action in `Cmd+K`.
- Immediately dismissible via the `SKIP INTRO [ESC]` button or pressing `Escape`.

## Accessibility & Device Guardrails

1. **Zero Motion Leakage:** Every scroll trigger, `mousemove` listener, and loop registered during `astro:page-load` must register a teardown callback with `MotionRegistry`.
2. **Reduced Motion Guarantee:** Under `prefers-reduced-motion: reduce`, `boot-gate` is skipped, `.skeleton-shimmer`, `.border-beam-runner`, and `#sky-music-player` transitions halt in CSS (`global.css`), `SkyBackground` renders a static frame without `rAF` loops, and all animated sections remain visible at `opacity: 1`.
3. **Touch Device Protection:** 2.5D tilt (`createAnimatable`), magnetic CTA attraction, and mouse-tracking spotlights activate **only** when `window.matchMedia('(pointer: fine)').matches` is true.
