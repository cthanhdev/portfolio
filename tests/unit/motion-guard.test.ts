import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MotionRegistry,
  prefersReducedMotion,
  supportsFinePointer,
} from '@lib/motion/registry';

describe('MotionRegistry & media guards', () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    vi.restoreAllMocks();
  });

  it('cleans up registered functions and revert/cancel/pause handles in LIFO order on destroyAll', () => {
    const registry = new MotionRegistry();
    const order: string[] = [];

    const fnCleanup = vi.fn(() => order.push('fn'));
    const revertHandle = { revert: vi.fn(() => order.push('revert')) };
    const cancelHandle = { cancel: vi.fn(() => order.push('cancel')) };
    const pauseHandle = { pause: vi.fn(() => order.push('pause')) };
    const throwingCleanup = vi.fn(() => {
      throw new Error('Detached node');
    });

    registry.register(fnCleanup);
    registry.register(revertHandle);
    registry.register(cancelHandle);
    registry.register(pauseHandle);
    registry.register(throwingCleanup);

    expect(registry.activeCount).toBe(5);

    expect(() => registry.destroyAll()).not.toThrow();

    expect(registry.activeCount).toBe(0);
    expect(fnCleanup).toHaveBeenCalledTimes(1);
    expect(revertHandle.revert).toHaveBeenCalledTimes(1);
    expect(cancelHandle.cancel).toHaveBeenCalledTimes(1);
    expect(pauseHandle.pause).toHaveBeenCalledTimes(1);
    expect(throwingCleanup).toHaveBeenCalledTimes(1);
    expect(order).toEqual(['pause', 'cancel', 'revert', 'fn']);
  });

  it('aborts DOM event listeners on destroyAll and provides a fresh AbortSignal afterwards', () => {
    const registry = new MotionRegistry();
    const target = document.createElement('button');
    const handler = vi.fn();

    const initialSignal = registry.signal;
    expect(initialSignal.aborted).toBe(false);

    registry.listen(target, 'click', handler);
    target.click();
    expect(handler).toHaveBeenCalledTimes(1);

    registry.destroyAll();
    expect(initialSignal.aborted).toBe(true);

    // Listener must no longer fire after destroyAll()
    target.click();
    expect(handler).toHaveBeenCalledTimes(1);

    // Subsequent route gets a fresh non-aborted signal
    const nextSignal = registry.signal;
    expect(nextSignal).not.toBe(initialSignal);
    expect(nextSignal.aborted).toBe(false);
  });

  it('respects prefers-reduced-motion and pointer:fine media queries', () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    expect(prefersReducedMotion()).toBe(true);
    expect(supportsFinePointer()).toBe(false);

    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === '(pointer: fine)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    expect(prefersReducedMotion()).toBe(false);
    expect(supportsFinePointer()).toBe(true);
  });

  it('returns false safely when window.matchMedia is unavailable', () => {
    // @ts-expect-error testing missing matchMedia fallback
    window.matchMedia = undefined;
    expect(prefersReducedMotion()).toBe(false);
    expect(supportsFinePointer()).toBe(false);
  });
});
