import { animate, createAnimatable, onScroll, scrambleText } from 'animejs';
import type { MotionRegistry } from './registry';
import { prefersReducedMotion, supportsFinePointer } from './registry';

function getActiveTab(container: HTMLElement): HTMLElement | null {
  return container.querySelector<HTMLElement>(
    '[aria-pressed="true"], [aria-selected="true"], [data-active="true"]',
  );
}

/**
 * Initializes ported micro-interaction primitives powered by Anime.js v4:
 * - Text Scramble ([data-text-scramble])
 * - Magnetic CTA ([data-magnetic], pointer:fine only)
 * - Cerulean Spotlight ([data-spotlight], pointer:fine only)
 * - Sliding Filter Indicator ([data-sliding-tabs])
 */
export function initPrimitives(registry: MotionRegistry): void {
  const reduced = prefersReducedMotion();
  const finePointer = supportsFinePointer();

  // 1. Text Scramble ([data-text-scramble])
  if (!reduced) {
    const scrambleTargets = document.querySelectorAll<HTMLElement>('[data-text-scramble]');
    scrambleTargets.forEach((el) => {
      const target =
        el.querySelector<HTMLElement>('[data-scramble-target]') ??
        (el.children.length === 0 ? el : null);
      if (!target) return;

      const originalText = (target.textContent ?? '').trim();
      if (!originalText) return;

      const scrollObserver = onScroll({
        target: el,
        enter: 'bottom-=8 top',
      });

      const scrollAnim = animate(target, {
        textContent: scrambleText({
          text: originalText,
          chars: 'A-Z0-9_*/.',
          duration: 300,
          revealRate: 75,
          settleDuration: 220,
        }),
        autoplay: scrollObserver,
      });

      registry.register(scrollObserver);
      registry.register(scrollAnim);

      if (finePointer && el.dataset.scrambleHover === 'true') {
        let hoverAnim: { revert: () => unknown } | null = null;
        registry.listen(el, 'pointerenter', () => {
          if (hoverAnim) hoverAnim.revert();
          hoverAnim = animate(target, {
            textContent: scrambleText({
              text: originalText,
              chars: 'A-Z0-9_*/.',
              duration: 260,
              revealRate: 85,
              settleDuration: 180,
            }),
          });
          registry.register(hoverAnim);
        });
      }
    });
  }

  // 2. Magnetic CTA ([data-magnetic], pointer:fine only)
  if (!reduced && finePointer) {
    const magneticEls = document.querySelectorAll<HTMLElement>('[data-magnetic]');
    magneticEls.forEach((el) => {
      const anim = createAnimatable(el, {
        translateX: { unit: 'px', duration: 160, ease: 'outQuad' },
        translateY: { unit: 'px', duration: 160, ease: 'outQuad' },
      });
      registry.register(anim);

      registry.listen(el, 'pointermove', (event: Event) => {
        const e = event as PointerEvent;
        if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;

        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;

        const normX = (e.clientX - rect.left) / rect.width - 0.5;
        const normY = (e.clientY - rect.top) / rect.height - 0.5;

        anim.translateX(normX * 12); // max ±6px
        anim.translateY(normY * 12);
      });

      registry.listen(el, 'pointerleave', () => {
        anim.translateX(0);
        anim.translateY(0);
      });
    });
  }

  // 3. Cerulean Spotlight ([data-spotlight], pointer:fine only)
  if (!reduced && finePointer) {
    const spotlightEls = document.querySelectorAll<HTMLElement>('[data-spotlight]');
    spotlightEls.forEach((el) => {
      registry.listen(el, 'pointermove', (event: Event) => {
        const e = event as PointerEvent;
        if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;

        const rect = el.getBoundingClientRect();
        const x = Math.round(e.clientX - rect.left);
        const y = Math.round(e.clientY - rect.top);
        el.style.setProperty('--spotlight-x', `${x}px`);
        el.style.setProperty('--spotlight-y', `${y}px`);
      });
    });
  }

  // 4. Sliding Filter Indicator ([data-sliding-tabs])
  const tabContainers = document.querySelectorAll<HTMLElement>('[data-sliding-tabs]');
  tabContainers.forEach((container) => {
    if (getComputedStyle(container).position === 'static') {
      container.style.position = 'relative';
    }

    let indicator = container.querySelector<HTMLElement>('[data-sliding-indicator]');
    let injected = false;
    if (!indicator) {
      indicator = document.createElement('span');
      indicator.setAttribute('data-sliding-indicator', 'true');
      indicator.setAttribute('aria-hidden', 'true');
      indicator.className =
        'pointer-events-none absolute left-0 top-0 h-[2px] rounded-full bg-vibrant-cerulean opacity-0 z-20';
      container.appendChild(indicator);
      injected = true;
    }

    const moveIndicator = (instant = false) => {
      const active = getActiveTab(container);
      if (!active || !indicator) {
        if (indicator) indicator.style.opacity = '0';
        return;
      }

      const x = active.offsetLeft;
      const y = injected ? active.offsetTop + active.offsetHeight - 2 : active.offsetTop;
      const w = active.offsetWidth;
      const h = injected ? 2 : active.offsetHeight;

      if (instant || reduced) {
        indicator.style.opacity = '1';
        indicator.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        indicator.style.width = `${w}px`;
        indicator.style.height = `${h}px`;
        return;
      }

      const anim = animate(indicator, {
        opacity: 1,
        translateX: x,
        translateY: y,
        width: w,
        height: h,
        duration: 240,
        ease: 'outCubic',
      });
      registry.register(anim);
    };

    // Initial placement without transition jump
    requestAnimationFrame(() => moveIndicator(true));

    registry.listen(container, 'click', () => {
      requestAnimationFrame(() => moveIndicator(false));
    });

    registry.listen(window, 'resize', () => {
      moveIndicator(true);
    });

    const observer = new MutationObserver(() => {
      moveIndicator(false);
    });
    observer.observe(container, {
      subtree: true,
      attributes: true,
      attributeFilter: ['aria-pressed', 'aria-selected', 'data-active'],
    });
    registry.register(() => observer.disconnect());
  });
}
