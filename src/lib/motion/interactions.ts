import { animate, createAnimatable, onScroll, splitText, stagger } from 'animejs';
import type { MotionRegistry } from './registry';
import { prefersReducedMotion, supportsFinePointer } from './registry';

function getGridItems(container: Element): HTMLElement[] {
  const explicitItems = Array.from(
    container.querySelectorAll<HTMLElement>('[data-stagger-item]'),
  );
  const items =
    explicitItems.length > 0
      ? explicitItems
      : Array.from(container.children).filter(
          (child): child is HTMLElement => child instanceof HTMLElement,
        );

  return items.filter(
    (item) =>
      !item.hasAttribute('hidden') &&
      !item.classList.contains('hidden') &&
      item.style.display !== 'none',
  );
}

/**
 * Re-animates visible items in a Bento/Skills/Archive grid after client-side filtering.
 */
export function reAnimateGrid(container: Element | string | null): void {
  const el =
    typeof container === 'string'
      ? document.querySelector(container)
      : container;
  if (!el) return;

  const visibleItems = getGridItems(el);
  if (visibleItems.length === 0) return;

  if (prefersReducedMotion()) {
    visibleItems.forEach((item) => {
      item.style.opacity = '1';
      item.style.transform = '';
    });
    return;
  }

  animate(visibleItems, {
    opacity: [0, 1],
    translateY: [10, 0],
    scale: [0.985, 1],
    duration: 360,
    delay: stagger(38, { start: 20 }),
    ease: 'outCubic',
  });
}

/**
 * Initializes 2.5D card tilt & backplate parallax, kinetic splitText headings,
 * staggered bento/grid reveals, and Z3 floating pixel particles.
 */
export function initInteractions(registry: MotionRegistry): void {
  const reduced = prefersReducedMotion();
  const finePointer = supportsFinePointer();

  // 1. 2.5D Card Tilt & Backplate Parallax ([data-tilt-card], pointer:fine only)
  if (!reduced && finePointer) {
    const tiltCards = document.querySelectorAll<HTMLElement>('[data-tilt-card]');
    tiltCards.forEach((card) => {
      const surface =
        card.querySelector<HTMLElement>('[data-spotlight]') ??
        card.querySelector<HTMLElement>(':scope > :not([data-tilt-backplate])') ??
        card;
      const backplate = card.querySelector<HTMLElement>('[data-tilt-backplate]');

      card.style.perspective = '900px';

      const surfaceAnim = createAnimatable(surface, {
        rotateX: { unit: 'deg', duration: 180, ease: 'outQuad' },
        rotateY: { unit: 'deg', duration: 180, ease: 'outQuad' },
      });
      registry.register(surfaceAnim);

      const backplateAnim = backplate
        ? createAnimatable(backplate, {
            translateX: { unit: 'px', duration: 220, ease: 'outQuad' },
            translateY: { unit: 'px', duration: 220, ease: 'outQuad' },
          })
        : null;
      if (backplateAnim) {
        registry.register(backplateAnim);
      }

      registry.listen(card, 'pointermove', (event: Event) => {
        const e = event as PointerEvent;
        if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;

        const rect = card.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;

        const normX = (e.clientX - rect.left) / rect.width - 0.5; // -0.5 .. +0.5
        const normY = (e.clientY - rect.top) / rect.height - 0.5;

        const rotY = normX * 7; // ±3.5deg
        const rotX = -normY * 7; // ±3.5deg

        surfaceAnim.rotateX(rotX);
        surfaceAnim.rotateY(rotY);

        if (backplateAnim) {
          backplateAnim.translateX(-normX * 8); // ±4px opposite parallax
          backplateAnim.translateY(-normY * 8);
        }
      });

      registry.listen(card, 'pointerleave', () => {
        surfaceAnim.rotateX(0);
        surfaceAnim.rotateY(0);
        if (backplateAnim) {
          backplateAnim.translateX(0);
          backplateAnim.translateY(0);
        }
      });
    });
  }

  // 2. Kinetic Hero / Section Typography ([data-split-heading])
  const splitHeadings = document.querySelectorAll<HTMLElement>('[data-split-heading]');
  splitHeadings.forEach((heading) => {
    if (reduced) {
      heading.style.opacity = '1';
      return;
    }

    const splitter = splitText(heading, {
      words: { wrap: 'clip' },
    });
    registry.register(splitter);

    if (splitter.words.length > 0) {
      const scrollObserver = onScroll({
        target: heading,
        enter: 'bottom-=12 top',
      });
      const wordAnim = animate(splitter.words, {
        translateY: ['24%', '0%'],
        opacity: [0, 1],
        duration: 540,
        delay: stagger(40),
        ease: 'outCubic',
        autoplay: scrollObserver,
      });
      registry.register(scrollObserver);
      registry.register(wordAnim);
    }
  });

  // 3. Bento & Matrix Staggered Reveals ([data-stagger-grid])
  const grids = document.querySelectorAll<HTMLElement>('[data-stagger-grid]');
  grids.forEach((grid) => {
    const items = getGridItems(grid);
    if (items.length === 0) return;

    if (reduced) {
      items.forEach((item) => {
        item.style.opacity = '1';
        item.style.transform = '';
      });
      return;
    }

    const scrollObserver = onScroll({
      target: grid,
      enter: 'bottom-=12 top',
    });

    const gridAnim = animate(items, {
      opacity: [0, 1],
      translateY: [14, 0],
      duration: 480,
      delay: stagger(55),
      ease: 'outCubic',
      autoplay: scrollObserver,
    });

    registry.register(scrollObserver);
    registry.register(gridAnim);
  });

  // 4. Z3 Floating Pixel Particles ([data-pixel-particle])
  if (!reduced) {
    const particles = document.querySelectorAll<HTMLElement>('[data-pixel-particle]');
    particles.forEach((particle, index) => {
      const dir = index % 2 === 0 ? 1 : -1;
      const duration = 4200 + (index % 4) * 750;
      const anim = animate(particle, {
        translateY: [0, dir * 8],
        translateX: [0, -dir * 5],
        opacity: [0.45, 0.9],
        duration,
        delay: index * 220,
        alternate: true,
        loop: true,
        ease: 'inOutSine',
      });
      registry.register(anim);
    });
  }
}
