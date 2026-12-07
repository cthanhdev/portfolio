# Architecture Overview

`cthanhdev-portfolio` uses a hybrid **static-first Astro 5** architecture paired with a single on-demand server endpoint (`POST /api/contact`) powered by `@astrojs/node` (`mode: 'standalone'`). Every content page is prerendered at build time for instant delivery while retaining full client-side navigation via Astro `<ClientRouter />` View Transitions and zero React runtime overhead.

## System Topology

```mermaid
flowchart TD
    subgraph Client["Browser Runtime (Astro View Transitions + Anime.js v4)"]
        Nav["Floating Navbar + Mobile Drawer + 2px Reading Bar"]
        CmdK["Cmd+K Command Palette (/search-index.json)"]
        Offline["Offline Detector (navigator.onLine & ?offline=1)"]
        Motion["MotionRegistry (src/lib/motion/*)"]
        Gate["Intro Boot Gate + 2.5D Aperture (1x/Session at /)"]
    end

    subgraph Pages["Prerendered Astro Routes (Static HTML)"]
        Home["/ (Overview + Selected Systems)"]
        About["/about (Philosophy + Timeline + HCMCOU Credentials)"]
        Skills["/skills (12 Official Full-Color Stack Slots)"]
        ProjList["/projects (Bento Archive + Filter)"]
        ProjDetail["/projects/[slug] (Public & NDA Transparency Views)"]
        LabList["/lab (Engineering Notes & Experiments Lab)"]
        LabDetail["/lab/[slug] (MDX Article + Sticky TOC + Copy Code)"]
        Contact["/contact (4-State Terminal Form)"]
        Errors["/404 & /500 (System Recovery)"]
    end

    subgraph Data["Build-Time Data & MDX Collections"]
        Profile["src/data/profile.ts"]
        SkillsData["src/data/skills.ts"]
        ExpData["src/data/experience.ts"]
        ProjectsMDX["src/content/projects/*.mdx"]
        LabMDX["src/content/lab/*.mdx"]
        SearchJSON["/search-index.json"]
    end

    subgraph Server["On-Demand Endpoint (prerender = false)"]
        ContactAPI["POST /api/contact (Zod Validation + Optional Resend Relay)"]
    end

    Pages --> Data
    CmdK --> SearchJSON
    Contact --> ContactAPI
    Client --> Pages
```

## Routing & Rendering Strategy

| Route | Mode | Description |
| :--- | :--- | :--- |
| `/` | Static | Overview hero, Boot Gate mount, KPIs, Featured Systems (`01.1*/`), Core Stack preview (`01.2*/`). |
| `/about` | Static | Engineering principles bento, vertical timeline, HCMCOU credentials, telemetry log (`02*/`). |
| `/skills` | Static | 12 modular skill tiles with real-time search, category pills, and empty state (`03*/`). |
| `/projects` | Static | 2.5D architectural Bento showcase with category filtering (`04*/`). |
| `/projects/[slug]` | Static | Public case study or NDA sanitized transparency view with topology SVG (`04.1*/`). |
| `/lab` | Static | Featured experiment card + technical writing feed (`05*/`). |
| `/lab/[slug]` | Static | MDX article with 2px reading progress bar, sticky TOC, and copyable code blocks. |
| `/contact` | Static | 4-state contact terminal (`Default`, `Validation Error`, `Sending`, `Success`) + direct channels (`06*/`). |
| `/search-index.json` | Static | Build-time JSON search index consumed by `CmdKModal`. |
| `/api/contact` | On-Demand (`prerender = false`) | Server endpoint validating payloads via `src/lib/validation/contact.ts` with rate-limiting and optional Resend relay. |
| `/404`, `/500` | Static | Architectural fault & recovery pages. |

## Path Aliases (`tsconfig.json`)

| Alias | Target Directory |
| :--- | :--- |
| `@components/*` | `src/components/*` |
| `@layouts/*` | `src/layouts/*` |
| `@lib/*` | `src/lib/*` |
| `@data/*` | `src/data/*` |
| `@styles/*` | `src/styles/*` |

## Design & HTML Audit Fixes Resolved

The implementation systematically fixes structural issues identified during the Stitch design audit:

1. **Consistent Mobile Navigation:** Every route mounts the `44×44px` hamburger button (`lg:hidden`) and full drawer containing all 6 routes (`Home`, `About`, `Skills`, `Projects`, `Blog / Lab`, `Contact`), `Cmd+K`, and `Resume`.
2. **Semantic Landmarks:** `<footer>` is always mounted outside `<main id="main-content">` inside `src/layouts/BaseLayout.astro`, accompanied by a keyboard skip-to-content link.
3. **Non-Overlapping Chapter Numbering:** Sections use unique monotonic indices (`01*/`, `01.1*/`, `01.2*/` on Home; `02*/` on About; `03*/` on Skills; `04*/` on Projects; `05*/` on Lab; `06*/` on Contact).
4. **Full-Color Official Brand SVGs:** `TechLogo.astro` renders authentic multi-color brand vectors via `simple-icons` and official brand paths—never recolored monochrome placeholders.
5. **Minimum Typography Floor:** `text-label-sm` is locked to `0.6875rem` (`11px`) across all micro-labels, telemetry badges, and status pills.

## View Transitions Lifecycle Safety

Because `<ClientRouter />` swaps DOM fragments without full page reloads, all event listeners, scroll triggers, and Anime.js v4 timelines are registered through `MotionRegistry` (`src/lib/motion/registry.ts`):

- Initialize on `astro:page-load`.
- Tear down (`revert()` / `pause()` / `AbortController.abort()`) on `astro:before-swap`.

See [MOTION_GUIDE.md](file:///D:/02-Projects/cthanhdev-portfolio/docs/MOTION_GUIDE.md) for full lifecycle details.
