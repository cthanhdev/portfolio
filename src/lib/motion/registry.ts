/**
 * MotionRegistry manages the lifecycle of Anime.js v4 animations, ScrollObservers,
 * TextSplitters, Animatables, and DOM event listeners across Astro View Transitions.
 */

export interface RevertibleHandle {
  revert?: () => unknown;
  pause?: () => unknown;
  cancel?: () => unknown;
}

export type CleanupEntry = RevertibleHandle | (() => void);

/**
 * Returns true when the user prefers reduced motion.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Returns true when the primary input mechanism is a fine pointer (mouse/trackpad).
 */
export function supportsFinePointer(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(pointer: fine)').matches;
}

export class MotionRegistry {
  private cleanups: CleanupEntry[] = [];
  private controller: AbortController = new AbortController();

  /**
   * AbortSignal tied to the current route lifecycle. Aborted on astro:before-swap.
   */
  get signal(): AbortSignal {
    if (this.controller.signal.aborted) {
      this.controller = new AbortController();
    }
    return this.controller.signal;
  }

  /**
   * Number of currently registered cleanup entries.
   */
  get activeCount(): number {
    return this.cleanups.length;
  }

  /**
   * Register an Anime.js v4 handle (Animation, Timeline, ScrollObserver, Animatable,
   * TextSplitter) or a custom cleanup callback to be torn down on route swap.
   */
  register<T extends CleanupEntry>(entry: T): T {
    this.cleanups.push(entry);
    return entry;
  }

  /**
   * Attach a DOM event listener automatically bound to the registry's AbortSignal.
   */
  listen<K extends keyof WindowEventMap>(
    target: Window,
    type: K,
    listener: (ev: WindowEventMap[K]) => unknown,
    options?: AddEventListenerOptions,
  ): void;
  listen<K extends keyof DocumentEventMap>(
    target: Document,
    type: K,
    listener: (ev: DocumentEventMap[K]) => unknown,
    options?: AddEventListenerOptions,
  ): void;
  listen<K extends keyof HTMLElementEventMap>(
    target: EventTarget,
    type: K | string,
    listener: EventListenerOrEventListenerObject,
    options?: AddEventListenerOptions,
  ): void;
  listen(
    target: EventTarget,
    type: string,
    listener: EventListenerOrEventListenerObject,
    options: AddEventListenerOptions = {},
  ): void {
    target.addEventListener(type, listener, {
      ...options,
      signal: this.signal,
    });
  }

  /**
   * Revert/pause all tracked animations and abort all route-scoped DOM listeners.
   */
  destroyAll(): void {
    const entries = this.cleanups.splice(0, this.cleanups.length);

    for (let i = entries.length - 1; i >= 0; i--) {
      const entry = entries[i];
      try {
        if (typeof entry === 'function') {
          entry();
        } else if (entry && typeof entry === 'object') {
          if (typeof entry.revert === 'function') {
            entry.revert();
          } else if (typeof entry.cancel === 'function') {
            entry.cancel();
          } else if (typeof entry.pause === 'function') {
            entry.pause();
          }
        }
      } catch {
        // Guard teardown against already-detached DOM nodes during view swaps.
      }
    }

    if (!this.controller.signal.aborted) {
      this.controller.abort();
    }
    this.controller = new AbortController();
  }
}

export const motionRegistry = new MotionRegistry();
