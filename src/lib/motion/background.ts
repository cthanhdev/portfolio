import { animate, svg } from 'animejs';
import type { AudioEnergySnapshot } from '@lib/audio/engine';
import { prefersReducedMotion, supportsFinePointer } from './registry';

export const MAX_TELEMETRY_PULSES = 6;
export const NODE_CONNECTION_MAX_DIST = 150;
export const CURSOR_FIELD_RADIUS = 140;
export const GRID_SPACING = 24;

export interface TelemetryPulse {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  createdAt: number;
}

interface ArchNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

interface DataStream {
  axis: 'x' | 'y';
  pos: number;
  lane: number;
  length: number;
  speed: number;
  alpha: number;
}

/**
 * Creates a new click telemetry radar pulse at (x, y).
 */
export function createTelemetryPulse(
  x: number,
  y: number,
  maxRadius = 140,
  now = Date.now(),
): TelemetryPulse {
  return {
    x,
    y,
    radius: 4,
    maxRadius: Math.max(16, maxRadius),
    alpha: 0.55,
    createdAt: now,
  };
}

/**
 * Appends a pulse and evicts the oldest entries if total exceeds `maxPulses`.
 */
export function appendPulse(
  pulses: readonly TelemetryPulse[],
  pulse: TelemetryPulse,
  maxPulses = MAX_TELEMETRY_PULSES,
): TelemetryPulse[] {
  const safeMax = Math.max(1, Math.floor(maxPulses));
  const next = [...pulses, pulse];
  if (next.length > safeMax) {
    return next.slice(next.length - safeMax);
  }
  return next;
}

/**
 * Advances active telemetry pulses by `dtMs` and prunes expired rings.
 */
export function advancePulses(
  pulses: readonly TelemetryPulse[],
  dtMs: number,
): TelemetryPulse[] {
  const safeDt = Number.isFinite(dtMs) && dtMs > 0 ? Math.min(dtMs, 100) : 0;
  if (safeDt === 0) return [...pulses];

  const durationMs = 760;
  const updated: TelemetryPulse[] = [];

  for (const pulse of pulses) {
    const step = ((pulse.maxRadius - 4) * safeDt) / durationMs;
    const nextRadius = pulse.radius + step;
    const progress = Math.min(1, Math.max(0, (nextRadius - 4) / (pulse.maxRadius - 4)));
    const nextAlpha = 0.55 * (1 - progress);

    if (progress < 1 && nextAlpha > 0.01) {
      updated.push({
        ...pulse,
        radius: nextRadius,
        alpha: nextAlpha,
      });
    }
  }

  return updated;
}

/**
 * Euclidean distance between two 2D points.
 */
export function computeDistance(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

/**
 * Computes distance-attenuated connection alpha in [0, baseAlpha].
 */
export function computeProximityAlpha(
  distance: number,
  maxDistance = NODE_CONNECTION_MAX_DIST,
  baseAlpha = 0.24,
): number {
  if (
    !Number.isFinite(distance) ||
    !Number.isFinite(maxDistance) ||
    maxDistance <= 0 ||
    distance < 0 ||
    distance >= maxDistance
  ) {
    return 0;
  }
  return Math.max(0, baseAlpha * (1 - distance / maxDistance));
}

/**
 * Normalizes audio reactive energy into [0, 1], returning 0 when paused or BG Sync is off.
 */
export function normalizeAudioEnergy(
  rawLevel: number,
  playing: boolean,
  bgSync: boolean,
): number {
  if (!playing || !bgSync || !Number.isFinite(rawLevel)) {
    return 0;
  }
  return Math.min(1, Math.max(0, rawLevel));
}

/**
 * Returns true when background animations are permitted.
 */
export function shouldAnimateBackground(reducedMotion = prefersReducedMotion()): boolean {
  return !reducedMotion;
}

/**
 * Returns true when a DOM event target is inside an interactive control or overlay
 * that should not spawn a background click telemetry pulse.
 */
export function isInteractiveElementTarget(target: EventTarget | null): boolean {
  if (!target || typeof (target as Element).closest !== 'function') {
    return false;
  }
  return Boolean(
    (target as Element).closest(
      'a, button, input, textarea, select, label, [role="button"], [data-music-player], [data-cmdk-panel]',
    ),
  );
}

interface AnimationControl {
  pause?: () => unknown;
  play?: () => unknown;
  revert?: () => unknown;
}

const initializedLayers = new WeakSet<HTMLElement>();

function readGlobalAudioEnergy(): number {
  if (typeof window === 'undefined' || typeof window.__skyAudioEnergy !== 'function') {
    return 0;
  }
  try {
    const snap: AudioEnergySnapshot = window.__skyAudioEnergy();
    return normalizeAudioEnergy(snap.level, snap.playing, snap.bgSync);
  } catch {
    return 0;
  }
}

function seedNodes(width: number, height: number): ArchNode[] {
  const isCompact = width < 640;
  const count = isCompact ? 18 : width < 1024 ? 26 : 36;
  const nodes: ArchNode[] = [];

  for (let i = 0; i < count; i++) {
    const angle = (i * 2.39996) % (Math.PI * 2);
    const speed = 0.14 + (i % 5) * 0.045;
    nodes.push({
      x: ((i * 197 + 43) % Math.max(1, Math.floor(width))) + 0.5,
      y: ((i * 131 + 29) % Math.max(1, Math.floor(height))) + 0.5,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: i % 4 === 0 ? 2.1 : 1.5,
    });
  }
  return nodes;
}

function seedStreams(width: number, height: number): DataStream[] {
  const cols = Math.max(4, Math.floor(width / GRID_SPACING));
  const rows = Math.max(4, Math.floor(height / GRID_SPACING));
  const count = width < 640 ? 5 : 9;
  const streams: DataStream[] = [];

  for (let i = 0; i < count; i++) {
    const horizontal = i % 2 === 0;
    const laneIndex = horizontal
      ? Math.max(1, Math.floor(((i + 1) * rows) / (count + 1)))
      : Math.max(1, Math.floor(((i + 1) * cols) / (count + 1)));

    streams.push({
      axis: horizontal ? 'x' : 'y',
      pos: (i * 140) % Math.max(1, horizontal ? width : height),
      lane: laneIndex * GRID_SPACING,
      length: 56 + (i % 3) * 26,
      speed: 0.75 + (i % 4) * 0.28,
      alpha: 0.16 + (i % 3) * 0.06,
    });
  }
  return streams;
}

/**
 * Initializes the persistent hybrid SVG (Anime.js v4) + 2D Canvas background engine.
 * Safe to invoke on astro:page-load; binds only once per persisted #sky-bg-layer element.
 */
export function initSkyBackground(): () => void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return () => {};
  }

  const layer = document.getElementById('sky-bg-layer');
  const canvas = layer?.querySelector<HTMLCanvasElement>('[data-sky-canvas]');
  if (!layer || !canvas) {
    return () => {};
  }

  if (initializedLayers.has(layer) || layer.dataset.skyBgInitialized === 'true') {
    return () => {};
  }

  initializedLayers.add(layer);
  layer.dataset.skyBgInitialized = 'true';
  if (!layer.dataset.pulseCount) {
    layer.dataset.pulseCount = '0';
  }

  const ctx = canvas.getContext('2d');
  const svgLayer = layer.querySelector<SVGSVGElement>('[data-sky-svg-layer]');
  const reduced = !shouldAnimateBackground();
  const finePointer = supportsFinePointer();

  let width = window.innerWidth || 1280;
  let height = window.innerHeight || 720;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  let nodes = seedNodes(width, height);
  let streams = seedStreams(width, height);
  let pulses: TelemetryPulse[] = [];

  const cursor = { active: false, x: -9999, y: -9999 };
  let lastScrollY = window.scrollY || 0;
  let scrollVelocity = 0;

  let rafId: number | null = null;
  let lastFrameTime = performance.now();
  const animeHandles: AnimationControl[] = [];

  const resizeCanvas = () => {
    const rect = layer.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width || window.innerWidth || 1280));
    height = Math.max(1, Math.round(rect.height || window.innerHeight || 720));
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // Keep existing nodes within new viewport bounds, or reseed on large size changes
    if (nodes.length === 0) {
      nodes = seedNodes(width, height);
    } else {
      nodes.forEach((n) => {
        n.x = Math.min(width, Math.max(0, n.x));
        n.y = Math.min(height, Math.max(0, n.y));
      });
    }
    streams = seedStreams(width, height);
  };

  const drawFrame = (now: number, stepSimulation: boolean) => {
    if (!ctx) return;

    const dtMs = Math.min(64, Math.max(1, now - lastFrameTime));
    lastFrameTime = now;
    const dtFactor = dtMs / 16.6667;

    const audioBoost = stepSimulation ? readGlobalAudioEnergy() : 0;

    if (stepSimulation) {
      scrollVelocity *= Math.pow(0.92, dtFactor);
      if (scrollVelocity < 0.01) scrollVelocity = 0;

      const nodeSpeedBoost = 1 + audioBoost * 0.45 + scrollVelocity * 0.25;
      for (const node of nodes) {
        node.x += node.vx * dtFactor * nodeSpeedBoost;
        node.y += node.vy * dtFactor * nodeSpeedBoost;

        if (node.x < -12) node.x = width + 12;
        if (node.x > width + 12) node.x = -12;
        if (node.y < -12) node.y = height + 12;
        if (node.y > height + 12) node.y = -12;
      }

      const streamBoost = 1 + scrollVelocity * 1.15 + audioBoost * 0.6;
      for (const stream of streams) {
        stream.pos += stream.speed * dtFactor * streamBoost;
        const limit = (stream.axis === 'x' ? width : height) + stream.length;
        if (stream.pos > limit) {
          stream.pos = -stream.length;
        }
      }

      pulses = advancePulses(pulses, dtMs);
    }

    ctx.clearRect(0, 0, width, height);

    // 1. Traveling 24px-grid data stream strokes
    for (const stream of streams) {
      const alpha = Math.min(0.45, stream.alpha + audioBoost * 0.16);
      if (stream.axis === 'x') {
        const grad = ctx.createLinearGradient(stream.pos - stream.length, stream.lane, stream.pos, stream.lane);
        grad.addColorStop(0, 'rgba(4, 141, 183, 0)');
        grad.addColorStop(1, `rgba(4, 141, 183, ${alpha.toFixed(3)})`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(stream.pos - stream.length, stream.lane + 0.5);
        ctx.lineTo(stream.pos, stream.lane + 0.5);
        ctx.stroke();
      } else {
        const grad = ctx.createLinearGradient(stream.lane, stream.pos - stream.length, stream.lane, stream.pos);
        grad.addColorStop(0, 'rgba(4, 141, 183, 0)');
        grad.addColorStop(1, `rgba(4, 141, 183, ${alpha.toFixed(3)})`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(stream.lane + 0.5, stream.pos - stream.length);
        ctx.lineTo(stream.lane + 0.5, stream.pos);
        ctx.stroke();
      }
    }

    // 2. Architectural node proximity connections (< 150px)
    const baseLineAlpha = 0.2 + audioBoost * 0.16;
    ctx.lineWidth = 1;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dist = computeDistance(a.x, a.y, b.x, b.y);
        const alpha = computeProximityAlpha(dist, NODE_CONNECTION_MAX_DIST, baseLineAlpha);
        if (alpha > 0.01) {
          ctx.strokeStyle = `rgba(152, 207, 227, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    // 3. Architectural nodes
    for (const node of nodes) {
      const r = node.radius + audioBoost * 0.55;
      ctx.fillStyle = `rgba(4, 141, 183, ${(0.24 + audioBoost * 0.18).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Cursor Field (pointer:fine only)
    if (stepSimulation && finePointer && cursor.active) {
      const startCol = Math.max(0, Math.floor((cursor.x - CURSOR_FIELD_RADIUS) / GRID_SPACING));
      const endCol = Math.ceil((cursor.x + CURSOR_FIELD_RADIUS) / GRID_SPACING);
      const startRow = Math.max(0, Math.floor((cursor.y - CURSOR_FIELD_RADIUS) / GRID_SPACING));
      const endRow = Math.ceil((cursor.y + CURSOR_FIELD_RADIUS) / GRID_SPACING);

      for (let col = startCol; col <= endCol; col++) {
        const gx = col * GRID_SPACING;
        for (let row = startRow; row <= endRow; row++) {
          const gy = row * GRID_SPACING;
          const d = computeDistance(gx, gy, cursor.x, cursor.y);
          const dotAlpha = computeProximityAlpha(d, CURSOR_FIELD_RADIUS, 0.52);
          if (dotAlpha > 0.02) {
            ctx.fillStyle = `rgba(4, 141, 183, ${dotAlpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(gx, gy, 1.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Connect up to 4 closest nodes within CURSOR_FIELD_RADIUS
      const nearest: Array<{ node: ArchNode; dist: number }> = [];
      for (const node of nodes) {
        const d = computeDistance(node.x, node.y, cursor.x, cursor.y);
        if (d < CURSOR_FIELD_RADIUS) {
          nearest.push({ node, dist: d });
        }
      }
      nearest.sort((a, b) => a.dist - b.dist);

      for (let i = 0; i < Math.min(4, nearest.length); i++) {
        const item = nearest[i];
        const tetherAlpha = computeProximityAlpha(item.dist, CURSOR_FIELD_RADIUS, 0.34);
        ctx.strokeStyle = `rgba(4, 141, 183, ${tetherAlpha.toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(item.node.x, item.node.y);
        ctx.lineTo(cursor.x, cursor.y);
        ctx.stroke();
      }
    }

    // 5. Click Telemetry Pulses (expanding 1px cerulean radar rings)
    for (const pulse of pulses) {
      ctx.strokeStyle = `rgba(4, 141, 183, ${pulse.alpha.toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(pulse.x, pulse.y, pulse.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Subtle audio modulation on SVG contour layer
    if (svgLayer) {
      const targetOpacity = 0.65 + audioBoost * 0.25;
      svgLayer.style.opacity = targetOpacity.toFixed(2);
    }
  };

  const startLoop = () => {
    if (reduced || rafId !== null || document.hidden) return;
    lastFrameTime = performance.now();
    const tick = (now: number) => {
      if (document.hidden) {
        rafId = null;
        return;
      }
      drawFrame(now, true);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
  };

  const stopLoop = () => {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  // Initial sizing & static render
  resizeCanvas();

  let resizeObserver: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      resizeCanvas();
      if (reduced) {
        drawFrame(performance.now(), false);
      }
    });
    resizeObserver.observe(layer);
  }

  const ac = new AbortController();
  const { signal } = ac;

  window.addEventListener(
    'resize',
    () => {
      resizeCanvas();
      if (reduced) {
        drawFrame(performance.now(), false);
      }
    },
    { passive: true, signal },
  );

  // Reduced motion: render one clean static frame and exit without starting animation loops
  if (reduced) {
    drawFrame(performance.now(), false);
    return () => {
      ac.abort();
      resizeObserver?.disconnect();
      initializedLayers.delete(layer);
      delete layer.dataset.skyBgInitialized;
    };
  }

  // Anime.js v4 SVG topographic contours + radar rotation
  if (svgLayer) {
    const contourPaths = Array.from(
      svgLayer.querySelectorAll<SVGGeometryElement>('[data-sky-contour]'),
    );
    if (contourPaths.length > 0) {
      try {
        const drawables = svg.createDrawable(contourPaths);
        const introDraw = animate(drawables, {
          draw: ['0 0', '0 1'],
          duration: 1200,
          ease: 'outCubic',
        });
        animeHandles.push(introDraw);
      } catch {
        // Ignore drawable init errors in headless/jsdom environments
      }

      contourPaths.forEach((pathEl, index) => {
        if (!pathEl.getAttribute('stroke-dasharray')) {
          pathEl.setAttribute('stroke-dasharray', '14 16');
        }
        const flowAnim = animate(pathEl, {
          strokeDashoffset: [60, 0],
          duration: 7200 + index * 1100,
          ease: 'linear',
          loop: true,
        });
        animeHandles.push(flowAnim);
      });
    }

    const contourGroups = svgLayer.querySelectorAll<SVGGElement>('[data-sky-contour-group]');
    contourGroups.forEach((group, index) => {
      const driftAnim = animate(group, {
        translateY: index % 2 === 0 ? [-6, 6] : [6, -6],
        duration: 9500 + index * 1800,
        ease: 'inOutSine',
        alternate: true,
        loop: true,
      });
      animeHandles.push(driftAnim);
    });

    const radarEls = svgLayer.querySelectorAll<SVGElement>('[data-sky-radar]');
    radarEls.forEach((radarEl, index) => {
      const rotAnim = animate(radarEl, {
        rotate: index % 2 === 0 ? '1turn' : '-1turn',
        duration: 48000 + index * 12000,
        ease: 'linear',
        loop: true,
      });
      animeHandles.push(rotAnim);
    });
  }

  // Interactive UX a): Cursor Field (pointer:fine only)
  if (finePointer) {
    window.addEventListener(
      'pointermove',
      (e: PointerEvent) => {
        if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
        cursor.active = true;
        cursor.x = e.clientX;
        cursor.y = e.clientY;
      },
      { passive: true, signal },
    );

    window.addEventListener(
      'pointerleave',
      () => {
        cursor.active = false;
      },
      { passive: true, signal },
    );
  }

  // Interactive UX b): Click Telemetry Pulse on non-interactive surface
  document.addEventListener(
    'pointerdown',
    (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (isInteractiveElementTarget(e.target)) return;

      pulses = appendPulse(
        pulses,
        createTelemetryPulse(e.clientX, e.clientY, 140),
        MAX_TELEMETRY_PULSES,
      );
      const currentCount = Number.parseInt(layer.dataset.pulseCount ?? '0', 10);
      const nextCount = (Number.isFinite(currentCount) ? currentCount : 0) + 1;
      layer.dataset.pulseCount = String(nextCount);
    },
    { passive: true, signal },
  );

  // Interactive UX c): Scroll Velocity & Parallax
  window.addEventListener(
    'scroll',
    () => {
      const currentY = window.scrollY || 0;
      const dy = currentY - lastScrollY;
      lastScrollY = currentY;
      scrollVelocity = Math.min(4, scrollVelocity + Math.abs(dy) * 0.035);

      if (svgLayer) {
        const parallaxY = Math.max(-28, Math.min(28, -currentY * 0.035));
        svgLayer.style.transform = `translate3d(0, ${parallaxY.toFixed(1)}px, 0)`;
      }
    },
    { passive: true, signal },
  );

  // Visibility pause/resume guard
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) {
        stopLoop();
        animeHandles.forEach((h) => h.pause?.());
      } else {
        animeHandles.forEach((h) => h.play?.());
        startLoop();
      }
    },
    { signal },
  );

  startLoop();

  return () => {
    ac.abort();
    stopLoop();
    resizeObserver?.disconnect();
    animeHandles.forEach((h) => h.revert?.());
    initializedLayers.delete(layer);
    delete layer.dataset.skyBgInitialized;
  };
}
