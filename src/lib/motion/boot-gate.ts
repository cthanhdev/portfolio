import { animate, createTimeline, stagger, svg } from 'animejs';
import type { MotionRegistry } from './registry';
import { prefersReducedMotion } from './registry';

const BOOT_STORAGE_KEY = 'cthanhdev_boot_seen';
export const REPLAY_INTRO_EVENT = 'cthanhdev:replay-intro';

function isHomePath(pathname: string): boolean {
  return pathname === '/' || pathname === '';
}

function getBootGateState(): { shouldRun: boolean; forced: boolean } {
  if (typeof window === 'undefined') {
    return { shouldRun: false, forced: false };
  }

  const params = new URLSearchParams(window.location.search);
  if (params.get('skip') === '1' || prefersReducedMotion()) {
    return { shouldRun: false, forced: false };
  }

  if (params.get('intro') === '1') {
    return { shouldRun: true, forced: true };
  }

  if (!isHomePath(window.location.pathname)) {
    return { shouldRun: false, forced: false };
  }

  try {
    return {
      shouldRun: window.sessionStorage.getItem(BOOT_STORAGE_KEY) !== '1',
      forced: false,
    };
  } catch {
    return { shouldRun: false, forced: false };
  }
}

function markBootSeen(): void {
  try {
    window.sessionStorage.setItem(BOOT_STORAGE_KEY, '1');
  } catch {
    // Ignore storage failures in restricted browser contexts.
  }
}

function hideGateImmediately(gate: HTMLElement): void {
  gate.setAttribute('hidden', '');
  gate.setAttribute('aria-hidden', 'true');
  gate.dataset.bootActive = 'false';
  gate.dataset.bootState = 'dismissed';
  document.documentElement.classList.remove('overflow-hidden');
}

function resetGateElements(gate: HTMLElement): void {
  const leftPane = gate.querySelector<HTMLElement>('[data-aperture-left]');
  const rightPane = gate.querySelector<HTMLElement>('[data-aperture-right]');
  const card = gate.querySelector<HTMLElement>('[data-boot-card]');
  const percentEl = gate.querySelector<HTMLElement>('[data-boot-percent]');
  const barEl = gate.querySelector<HTMLElement>('[data-boot-bar]');
  const statusEl = gate.querySelector<HTMLElement>('[data-boot-status]');
  const enterBtn = gate.querySelector<HTMLButtonElement>('[data-boot-enter]');
  const logLines = gate.querySelectorAll<HTMLElement>('[data-boot-log]');

  if (leftPane) leftPane.style.transform = 'translateX(0%)';
  if (rightPane) rightPane.style.transform = 'translateX(0%)';
  if (card) {
    card.style.opacity = '1';
    card.style.transform = 'scale(1)';
  }
  if (percentEl) percentEl.textContent = '000%';
  if (barEl) barEl.style.transform = 'scaleX(0)';
  if (statusEl) statusEl.textContent = 'BOOT.SEQUENCE // INITIALIZING_NODES';
  if (enterBtn) {
    enterBtn.disabled = true;
    enterBtn.classList.add('opacity-0', 'pointer-events-none');
    enterBtn.classList.remove('opacity-100');
  }
  logLines.forEach((line) => {
    line.style.opacity = '0';
    line.style.transform = 'translateY(6px)';
  });
}

/**
 * Coordinates the `/` Intro Preloader Boot Gate -> 2.5D Aperture Gate -> Home Reveal.
 */
export function initBootGate(registry: MotionRegistry): void {
  const gate = document.querySelector<HTMLElement>('[data-boot-gate]');
  if (!gate) return;

  let activeTimeline: { revert: () => unknown; pause: () => unknown } | null = null;
  let autoAdvanceTimer: number | null = null;
  let isOpeningAperture = false;

  const clearTimersAndAnims = () => {
    if (autoAdvanceTimer !== null) {
      window.clearTimeout(autoAdvanceTimer);
      autoAdvanceTimer = null;
    }
    if (activeTimeline) {
      activeTimeline.pause();
      activeTimeline.revert();
      activeTimeline = null;
    }
  };

  registry.register(() => {
    clearTimersAndAnims();
    document.documentElement.classList.remove('overflow-hidden');
  });

  const dismissNow = () => {
    clearTimersAndAnims();
    markBootSeen();
    hideGateImmediately(gate);
  };

  const openAperture = () => {
    if (isOpeningAperture || gate.hasAttribute('hidden')) return;
    isOpeningAperture = true;

    if (autoAdvanceTimer !== null) {
      window.clearTimeout(autoAdvanceTimer);
      autoAdvanceTimer = null;
    }

    gate.dataset.bootState = 'opening';
    const leftPane = gate.querySelector<HTMLElement>('[data-aperture-left]');
    const rightPane = gate.querySelector<HTMLElement>('[data-aperture-right]');
    const card = gate.querySelector<HTMLElement>('[data-boot-card]');

    const apertureTl = createTimeline({
      defaults: { ease: 'outExpo', duration: 640 },
      onComplete: () => {
        markBootSeen();
        hideGateImmediately(gate);
        isOpeningAperture = false;
      },
    });

    if (card) {
      apertureTl.add(card, {
        opacity: [1, 0],
        scale: [1, 0.96],
        duration: 320,
        ease: 'outQuad',
      });
    }

    if (leftPane) {
      apertureTl.add(
        leftPane,
        {
          translateX: ['0%', '-100%'],
        },
        card ? 140 : 0,
      );
    }

    if (rightPane) {
      apertureTl.add(
        rightPane,
        {
          translateX: ['0%', '100%'],
        },
        card ? 140 : 0,
      );
    }

    activeTimeline = apertureTl;
    registry.register(apertureTl);
  };

  const startSequence = () => {
    if (prefersReducedMotion()) {
      markBootSeen();
      hideGateImmediately(gate);
      return;
    }

    clearTimersAndAnims();
    isOpeningAperture = false;
    resetGateElements(gate);

    gate.removeAttribute('hidden');
    gate.setAttribute('aria-hidden', 'false');
    gate.dataset.bootActive = 'true';
    gate.dataset.bootState = 'booting';
    document.documentElement.classList.add('overflow-hidden');

    const percentEl = gate.querySelector<HTMLElement>('[data-boot-percent]');
    const barEl = gate.querySelector<HTMLElement>('[data-boot-bar]');
    const statusEl = gate.querySelector<HTMLElement>('[data-boot-status]');
    const enterBtn = gate.querySelector<HTMLButtonElement>('[data-boot-enter]');
    const logLines = Array.from(gate.querySelectorAll<HTMLElement>('[data-boot-log]'));
    const radarRings = gate.querySelectorAll<SVGGeometryElement>('.boot-radar-ring');

    const counter = { progress: 0 };

    const tl = createTimeline({
      defaults: { ease: 'outCubic' },
    });

    if (radarRings.length > 0) {
      const drawableRings = svg.createDrawable(radarRings);
      tl.add(
        drawableRings,
        {
          draw: ['0 0', '0 1'],
          duration: 900,
          delay: stagger(110),
          ease: 'inOutQuad',
        },
        0,
      );
    }

    tl.add(
      counter,
      {
        progress: [0, 100],
        duration: 1250,
        ease: 'inOutCubic',
        onUpdate: () => {
          const val = Math.min(100, Math.max(0, Math.round(counter.progress)));
          if (percentEl) {
            percentEl.textContent = `${String(val).padStart(3, '0')}%`;
          }
          if (barEl) {
            barEl.style.transform = `scaleX(${val / 100})`;
          }
        },
      },
      100,
    );

    if (logLines.length > 0) {
      tl.add(
        logLines,
        {
          opacity: [0, 1],
          translateY: [6, 0],
          duration: 240,
          delay: stagger(150),
          ease: 'outQuad',
        },
        140,
      );
    }

    tl.call(() => {
      if (gate.hasAttribute('hidden')) return;
      gate.dataset.bootState = 'ready';
      if (statusEl) {
        statusEl.textContent = 'SYSTEM.READY // 100% VERIFIED';
      }
      if (enterBtn) {
        enterBtn.disabled = false;
        enterBtn.classList.remove('opacity-0', 'pointer-events-none');
        enterBtn.classList.add('opacity-100');
        animate(enterBtn, {
          opacity: [0, 1],
          translateY: [6, 0],
          duration: 260,
          ease: 'outCubic',
        });
      }
      autoAdvanceTimer = window.setTimeout(() => {
        openAperture();
      }, 950);
    });

    activeTimeline = tl;
    registry.register(tl);
  };

  const skipBtn = gate.querySelector<HTMLButtonElement>('[data-boot-skip]');
  const enterBtn = gate.querySelector<HTMLButtonElement>('[data-boot-enter]');

  if (skipBtn) {
    registry.listen(skipBtn, 'click', (e) => {
      e.preventDefault();
      dismissNow();
    });
  }

  if (enterBtn) {
    registry.listen(enterBtn, 'click', (e) => {
      e.preventDefault();
      openAperture();
    });
  }

  registry.listen(window, 'keydown', (e: KeyboardEvent) => {
    if (gate.hasAttribute('hidden')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      dismissNow();
    } else if (e.key === 'Enter' && gate.dataset.bootState === 'ready') {
      e.preventDefault();
      openAperture();
    }
  });

  registry.listen(window, REPLAY_INTRO_EVENT, () => {
    startSequence();
  });

  const { shouldRun } = getBootGateState();
  if (shouldRun) {
    startSequence();
  } else {
    hideGateImmediately(gate);
  }
}
