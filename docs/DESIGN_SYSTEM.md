# Sky-Tech Editorial Design System

The **Sky-Tech Editorial** design system balances high-precision architectural clarity with approachable editorial readability. It avoids dark-mode clichés in favor of a crisp daylight blueprint surface (`#FFFFFF` & `#e5f4fb`) accented by vibrant cerulean (`#048db7`) and deep cerulean (`#036F92`).

All tokens are defined in [tokens.css](file:///D:/02-Projects/cthanhdev-portfolio/src/styles/tokens.css) using Tailwind CSS v4 `@theme` and extended with utility classes in [global.css](file:///D:/02-Projects/cthanhdev-portfolio/src/styles/global.css).

## Color Palette & Contrast

| Token | Hex Value | Role | Usage Notes |
| :--- | :--- | :--- | :--- |
| `--color-primary` / `deep-cerulean` | `#036F92` | Primary Actions & Links | WCAG AA+ contrast (`> 4.5:1`) with white `#FFFFFF` text |
| `--color-vibrant-cerulean` | `#048db7` | Active Borders, Focus Rings, Beams | SVG strokes, status dots, spotlight glow, focus outlines |
| `--color-abyssal-ink` | `#072A3A` | Primary Ink (`on-surface`) | Headings, body emphasis, primary monospace values |
| `--color-ocean-slate` | `#355C70` | Secondary Ink (`on-surface-variant`) | Descriptions, metadata, secondary labels |
| `--color-surface` | `#FFFFFF` | Primary Canvas | Main page background & front card faces |
| `--color-sky-mist` | `#e5f4fb` | Surface Variant | Code blocks, telemetry panels, skeleton base |
| `--color-ice-sky` | `#d0ecf7` | Primary Container | Active Cmd+K rows, badge fills, offline banner |
| `--color-horizon-blue` | `#98cfe3` | Outline & Architectural Lines | `1px` card borders, `24px` dot matrix, timeline contours |
| `--color-alert-crimson` | `#B42318` | Error Ink & Borders | Form validation errors, `500` alert borders |
| `--color-soft-coral` | `#FDECEC` | Error Container | Validation error banner & invalid input fill |

## Typography Scale

Three Google Fonts are preconnected and loaded with `display=swap`:

- **Display & Headlines (`--font-display`, `--font-headline`):** `Space Grotesk`
- **Body Copy (`--font-body`):** `Plus Jakarta Sans`
- **Technical Labels & Code (`--font-label`):** `JetBrains Mono`

| Utility Class | Font Family | Size | Line Height | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `.text-display-lg` | Space Grotesk | `clamp(2.25rem, 4.5vw, 3.5rem)` | `1.08` | Hero H1 display |
| `.text-headline-lg` | Space Grotesk | `clamp(1.75rem, 3vw, 2.375rem)` | `1.15` | Page section headers |
| `.text-headline-md` | Space Grotesk | `clamp(1.375rem, 2.2vw, 1.75rem)` | `1.22` | Sub-section headers |
| `.text-headline-sm` | Space Grotesk | `1.125rem` (`18px`) | `1.30` | Card titles |
| `.text-body-lg` | Plus Jakarta Sans | `1.0625rem` (`17px`) | `1.65` | Hero lead copy |
| `.text-body-md` | Plus Jakarta Sans | `0.9375rem` (`15px`) | `1.60` | Standard prose & card descriptions |
| `.text-label-md` | JetBrains Mono | `0.75rem` (`12px`) | `1.40` | Filter pills, chapter tags, KPI labels |
| `.text-label-sm` | JetBrains Mono | `0.6875rem` (`11px`) | `1.35` | Strict minimum readable font floor (`>= 11px`) |

Always apply `.tabular-nums` on dynamic counters, timestamps, percentages, and ASCII telemetry metrics to prevent horizontal jitter during animations.

## Spatial Depth Layers (`Z0` – `Z3`)

1. **`Z0` — Architectural Canvas:** `.dot-matrix-bg` (`24px × 24px` radial gradient `#98cfe3` at `35%` opacity) + faint concentric wireframe arcs.
2. **`Z1` — Offset Backplates:** `Card25D.astro` renders an architectural offset backplate (`+6px X, +6px Y`, `1px solid #98cfe3`) behind elevated cards.
3. **`Z2` — Elevated Surfaces:** Crisp `#FFFFFF` cards with `1px` `#98cfe3` outlines, `12px`–`16px` radii (`--radius-md`, `--radius-lg`), and cerulean shadow elevation (`--shadow-cerulean-sm`, `--shadow-cerulean-md`).
4. **`Z3` — Interactive Overlays & Particles:** Floating frosted-glass Navbar (`56px`, `backdrop-blur-[14px]`), `Cmd+K` dialog (`--shadow-modal`), and subtle `4px` cerulean pixel accents.

## Core UI Primitives (`src/components/ui/`)

- `Button.astro`: `primary`, `secondary`, `ghost`, `icon` variants; supports `<a>` and `<button>`, enforces touch-safe height (`>= 36px` desktop / `44px` touch).
- `Card25D.astro`: Elevated 2.5D frame with optional offset backplate and `[data-tilt-card]` / `[data-spotlight]` hooks.
- `Chip.astro`: `filter` (`aria-pressed`), `status`, `tag`, `nda`, and `cached` variants.
- `Alert.astro`: `info`, `offline`, and `error` (`border-2 #B42318`) diagnostic banners.
- `SkeletonBlock.astro`: `.skeleton-shimmer` placeholder (`#e5f4fb` -> `#d0ecf7`, disabled under `prefers-reduced-motion: reduce`).
- `EmptyState.astro`: ASCII schematic empty state with `Reset Filters` trigger.
- `BorderBeam.astro`: Animated `1.5px` cerulean edge beam for featured containers.
- `TechLogo.astro`: Renders full-color official SVG brand logos for all 12 stack technologies plus GitHub and LinkedIn.

## Do's & Don'ts

- **Do** keep code blocks on light surfaces (`#e5f4fb` / `#FFFFFF` with `github-light` Shiki theme) consistent with the editorial blueprint canvas.
- **Do** preserve `.focus-sky` (`2px solid #048db7` + cerulean halo) on every interactive element.
- **Don't** render text smaller than `11px` (`text-label-sm`).
- **Don't** recolor official brand logos into monochrome gray/blue silhouettes; keep authentic brand colors.
- **Don't** run infinite shimmer or floating loops when `prefers-reduced-motion: reduce` is active.
