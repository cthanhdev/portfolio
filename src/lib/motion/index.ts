import { initBootGate, REPLAY_INTRO_EVENT } from './boot-gate';
import { initInteractions, reAnimateGrid } from './interactions';
import { initPrimitives } from './primitives';
import { motionRegistry, prefersReducedMotion, supportsFinePointer } from './registry';
import { initSchematics } from './schematics';

let lifecycleBound = false;
let pageLoadHandledForCurrentView = false;

/**
 * Mounts all Anime.js v4 motion modules for the active DOM.
 * Safe to invoke directly or via Astro View Transitions `astro:page-load`.
 */
export function runMotion(): void {
  motionRegistry.destroyAll();
  initBootGate(motionRegistry);
  initSchematics(motionRegistry);
  initInteractions(motionRegistry);
  initPrimitives(motionRegistry);
}

/**
 * Binds the global Astro View Transitions lifecycle (`astro:page-load` & `astro:before-swap`)
 * once per browser session.
 */
export function initMotion(): void {
  if (typeof document === 'undefined') return;

  if (!lifecycleBound) {
    lifecycleBound = true;
    document.addEventListener('astro:before-swap', () => {
      pageLoadHandledForCurrentView = false;
      motionRegistry.destroyAll();
    });
    document.addEventListener('astro:page-load', () => {
      pageLoadHandledForCurrentView = true;
      runMotion();
    });
  }

  // Fallback for environments without Astro ClientRouter (e.g. direct tests)
  if (document.readyState === 'complete' && !pageLoadHandledForCurrentView) {
    window.setTimeout(() => {
      if (!pageLoadHandledForCurrentView) {
        pageLoadHandledForCurrentView = true;
        runMotion();
      }
    }, 0);
  }
}

export {
  motionRegistry,
  prefersReducedMotion,
  supportsFinePointer,
  reAnimateGrid,
  REPLAY_INTRO_EVENT,
};
