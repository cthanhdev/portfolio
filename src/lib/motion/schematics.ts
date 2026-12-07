import { animate, onScroll, stagger, svg } from 'animejs';
import type { MotionRegistry } from './registry';
import { prefersReducedMotion } from './registry';

interface ParsedCounter {
  prefix: string;
  target: number;
  suffix: string;
  decimals: number;
}

function parseCounterConfig(el: HTMLElement): ParsedCounter | null {
  const rawTarget = el.dataset.target;
  if (rawTarget !== undefined && rawTarget !== '') {
    const target = Number(rawTarget);
    if (!Number.isFinite(target)) return null;
    const explicitDecimals = el.dataset.decimals
      ? Number(el.dataset.decimals)
      : rawTarget.includes('.')
        ? rawTarget.split('.')[1].length
        : 0;
    return {
      prefix: el.dataset.prefix ?? '',
      target,
      suffix: el.dataset.suffix ?? '',
      decimals: Number.isFinite(explicitDecimals) ? explicitDecimals : 0,
    };
  }

  const text = (el.textContent ?? '').trim();
  const match = text.match(/^([^\d.-]*)([-+]?\d+(?:\.\d+)?)(.*)$/);
  if (!match) return null;

  const [, prefix, numericPart, suffix] = match;
  const target = Number(numericPart);
  if (!Number.isFinite(target)) return null;

  const decimals = numericPart.includes('.') ? numericPart.split('.')[1].length : 0;
  return {
    prefix,
    target,
    suffix,
    decimals,
  };
}

function formatCounterValue(value: number, config: ParsedCounter): string {
  const formatted =
    config.decimals > 0 ? value.toFixed(config.decimals) : String(Math.round(value));
  return `${config.prefix}${formatted}${config.suffix}`;
}

/**
 * Initializes scroll-triggered 1px SVG wireframe drawing, animated data-flow beams,
 * and tabular-nums KPI counters.
 */
export function initSchematics(registry: MotionRegistry): void {
  const reduced = prefersReducedMotion();

  // 1. Wireframe SVG line drawing + Animated Beam pulses on [data-schematic]
  const schematics = document.querySelectorAll<HTMLElement | SVGElement>('[data-schematic]');
  schematics.forEach((schematic) => {
    const explicitDrawables = schematic.querySelectorAll<SVGGeometryElement>('[data-draw-path]');
    const candidateDrawables =
      explicitDrawables.length > 0
        ? Array.from(explicitDrawables)
        : Array.from(
            schematic.querySelectorAll<SVGGeometryElement>(
              'path, line, polyline, polygon, rect, circle, ellipse',
            ),
          ).filter((node) => !node.hasAttribute('data-beam-path') && !node.hasAttribute('data-no-draw'));

    if (!reduced && candidateDrawables.length > 0) {
      const drawables = svg.createDrawable(candidateDrawables);
      const scrollObserver = onScroll({
        target: schematic,
        enter: 'bottom-=16 top',
      });
      const drawAnim = animate(drawables, {
        draw: ['0 0', '0 1'],
        duration: 900,
        delay: stagger(35),
        ease: 'outCubic',
        autoplay: scrollObserver,
      });
      registry.register(scrollObserver);
      registry.register(drawAnim);
    }

    // Animated Beam pulses along [data-beam-path]
    const beamPaths = schematic.querySelectorAll<SVGGeometryElement>('[data-beam-path]');
    beamPaths.forEach((beamPath, index) => {
      if (reduced) {
        beamPath.style.opacity = '0.55';
        return;
      }

      if (!beamPath.getAttribute('stroke-dasharray')) {
        beamPath.setAttribute('stroke-dasharray', '10 18');
      }

      const beamAnim = animate(beamPath, {
        strokeDashoffset: [28, 0],
        duration: 1600 + index * 180,
        ease: 'linear',
        loop: true,
      });
      registry.register(beamAnim);

      const dotSelector = beamPath.getAttribute('data-beam-dot');
      const pulseDot = dotSelector
        ? schematic.querySelector<SVGElement>(dotSelector)
        : null;
      if (pulseDot) {
        try {
          const motionPath = svg.createMotionPath(beamPath);
          const dotAnim = animate(pulseDot, {
            ...motionPath,
            duration: 2400 + index * 200,
            ease: 'inOutSine',
            loop: true,
          });
          registry.register(dotAnim);
        } catch {
          // Fallback cleanly if motion path cannot be computed for non-path geometry.
        }
      }
    });
  });

  // Also support standalone [data-beam-path] outside [data-schematic]
  if (!reduced) {
    const standaloneBeams = Array.from(
      document.querySelectorAll<SVGGeometryElement>('[data-beam-path]'),
    ).filter((el) => !el.closest('[data-schematic]'));

    standaloneBeams.forEach((beamPath, index) => {
      if (!beamPath.getAttribute('stroke-dasharray')) {
        beamPath.setAttribute('stroke-dasharray', '10 18');
      }
      const anim = animate(beamPath, {
        strokeDashoffset: [28, 0],
        duration: 1600 + index * 150,
        ease: 'linear',
        loop: true,
      });
      registry.register(anim);
    });
  }

  // 2. Number Ticker KPI counters on [data-counter]
  const counters = document.querySelectorAll<HTMLElement>('[data-counter]');
  counters.forEach((el) => {
    const config = parseCounterConfig(el);
    if (!config) return;

    el.classList.add('tabular-nums');

    if (reduced) {
      el.textContent = formatCounterValue(config.target, config);
      return;
    }

    const state = { value: 0 };
    el.textContent = formatCounterValue(0, config);

    const scrollObserver = onScroll({
      target: el,
      enter: 'bottom-=10 top',
    });

    const counterAnim = animate(state, {
      value: [0, config.target],
      duration: 1050,
      ease: 'outExpo',
      autoplay: scrollObserver,
      onUpdate: () => {
        el.textContent = formatCounterValue(state.value, config);
      },
      onComplete: () => {
        el.textContent = formatCounterValue(config.target, config);
      },
    });

    registry.register(scrollObserver);
    registry.register(counterAnim);
  });
}
