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
| `interactions.ts` | 2.5D card tilt & backplate parallax (`[data-tilt-card]`), kinetic headings (`[data-split-heading]`), staggered bento grids, and Z3 pixel floaters. | `createAnimatable`, `splitText`, `stagger` |
| `primitives.ts` | Ported micro-interactions: Text Scramble (`[data-text-scramble]`), Magnetic CTAs (`[data-magnetic]`), Cerulean Spotlight (`[data-spotlight]`), and Sliding Filter Tabs (`[data-sliding-tabs]`). | `createAnimatable`, `animate` |

## Ecosystem Mapping (`animejs`, `magicui`, `motion-primitives`)

| Pattern | Source Inspiration | Implementation in `cthanhdev-portfolio` |
| :--- | :--- | :--- |
| **Core Timelines, SVG Draw, Scroll & SplitText** | `juliangarnier/anime` (v4) | Direct modular ESM imports from `animejs` inside `src/lib/motion/*` |
| **Animated Beam & Border Beam** | `magicuidesign/magicui` | SVG `1px` traveling data pulses in `schematics.ts` + CSS/SVG runner in `BorderBeam.astro` |
| **Number Ticker & Terminal Typing** | `magicuidesign/magicui` | `tabular-nums` counter tweening in `schematics.ts` + sequential boot/terminal logs in `boot-gate.ts` |
| **Text Scramble, Magnetic, Spotlight, Tilt, Sliding Tabs** | `ibelick/motion-primitives` | Implemented in `primitives.ts` & `interactions.ts`, managed by `MotionRegistry` |

## Intro Boot Gate Rules

- Mounts **only** on `/` (`src/pages/index.astro`).
- Automatically skipped if `sessionStorage.getItem('cthanhdev_boot_seen') === '1'`, if `?skip=1` is present, or when `prefers-reduced-motion: reduce` is enabled.
- Can be replayed at any time via `/?intro=1` or the *"Replay Intro Boot Gate"* action in `Cmd+K`.
- Immediately dismissible via the `SKIP INTRO [ESC]` button or pressing `Escape`.

## Accessibility & Device Guardrails

1. **Zero Motion Leakage:** Every scroll trigger, `mousemove` listener, and loop registered during `astro:page-load` must register a teardown callback with `MotionRegistry`.
2. **Reduced Motion Guarantee:** Under `prefers-reduced-motion: reduce`, `boot-gate` is skipped, `.skeleton-shimmer` and `.border-beam-runner` animations halt in CSS (`global.css`), and all animated sections remain visible at `opacity: 1`.
3. **Touch Device Protection:** 2.5D tilt (`createAnimatable`), magnetic CTA attraction, and mouse-tracking spotlights activate **only** when `window.matchMedia('(pointer: fine)').matches` is true.
