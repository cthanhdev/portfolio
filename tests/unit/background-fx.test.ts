import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  advancePulses,
  appendPulse,
  computeDistance,
  computeProximityAlpha,
  createTelemetryPulse,
  isInteractiveElementTarget,
  MAX_TELEMETRY_PULSES,
  NODE_CONNECTION_MAX_DIST,
  normalizeAudioEnergy,
  shouldAnimateBackground,
  type TelemetryPulse,
} from '@lib/motion/background';

describe('background FX pure helpers', () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    vi.restoreAllMocks();
  });

  it('creates telemetry pulses with expected initial geometry and minimum maxRadius', () => {
    const pulse = createTelemetryPulse(120, 240, 140, 1000);
    expect(pulse).toEqual({
      x: 120,
      y: 240,
      radius: 4,
      maxRadius: 140,
      alpha: 0.55,
      createdAt: 1000,
    });

    const clamped = createTelemetryPulse(10, 20, 4, 2000);
    expect(clamped.maxRadius).toBe(16);
  });

  it('caps active pulses at MAX_TELEMETRY_PULSES (6) by evicting oldest entries', () => {
    let pulses: TelemetryPulse[] = [];
    for (let i = 0; i < 10; i++) {
      pulses = appendPulse(pulses, createTelemetryPulse(i * 10, i * 20, 140, i));
    }

    expect(MAX_TELEMETRY_PULSES).toBe(6);
    expect(pulses).toHaveLength(6);
    expect(pulses[0].createdAt).toBe(4);
    expect(pulses[5].createdAt).toBe(9);
  });

  it('advances telemetry pulses over time and prunes expired rings', () => {
    const initial = [createTelemetryPulse(100, 100, 140, 0)];

    // Zero or negative dt leaves pulses unchanged
    expect(advancePulses(initial, 0)).toEqual(initial);
    expect(advancePulses(initial, -16)).toEqual(initial);

    // Mid-lifecycle frame expands radius and lowers alpha
    const mid = advancePulses(initial, 100);
    expect(mid).toHaveLength(1);
    expect(mid[0].radius).toBeGreaterThan(4);
    expect(mid[0].alpha).toBeLessThan(0.55);
    expect(mid[0].alpha).toBeGreaterThan(0.01);

    // Stepping across full 760ms+ lifecycle expires and removes the pulse
    let current = initial;
    for (let i = 0; i < 10; i++) {
      current = advancePulses(current, 100);
    }
    expect(current).toHaveLength(0);
  });

  it('computes Euclidean distance and attenuated proximity alpha accurately', () => {
    expect(computeDistance(0, 0, 3, 4)).toBe(5);
    expect(computeDistance(10, 20, 10, 20)).toBe(0);

    expect(computeProximityAlpha(0, NODE_CONNECTION_MAX_DIST, 0.24)).toBeCloseTo(0.24, 5);
    expect(computeProximityAlpha(75, 150, 0.24)).toBeCloseTo(0.12, 5);
    expect(computeProximityAlpha(150, 150, 0.24)).toBe(0);
    expect(computeProximityAlpha(220, 150, 0.24)).toBe(0);
    expect(computeProximityAlpha(-5, 150, 0.24)).toBe(0);
    expect(computeProximityAlpha(Number.NaN, 150, 0.24)).toBe(0);
    expect(computeProximityAlpha(10, 0, 0.24)).toBe(0);
  });

  it('normalizes audio energy only when playing and bgSync are enabled', () => {
    expect(normalizeAudioEnergy(0.65, true, true)).toBe(0.65);
    expect(normalizeAudioEnergy(1.9, true, true)).toBe(1);
    expect(normalizeAudioEnergy(-0.2, true, true)).toBe(0);
    expect(normalizeAudioEnergy(0.65, false, true)).toBe(0);
    expect(normalizeAudioEnergy(0.65, true, false)).toBe(0);
    expect(normalizeAudioEnergy(Number.NaN, true, true)).toBe(0);
  });

  it('disables background animation when prefers-reduced-motion is true', () => {
    expect(shouldAnimateBackground(true)).toBe(false);
    expect(shouldAnimateBackground(false)).toBe(true);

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

    expect(shouldAnimateBackground()).toBe(false);
  });

  it('distinguishes interactive controls and overlays from non-interactive background surfaces', () => {
    const link = document.createElement('a');
    const nestedSpan = document.createElement('span');
    link.appendChild(nestedSpan);

    const btn = document.createElement('button');
    const roleBtn = document.createElement('div');
    roleBtn.setAttribute('role', 'button');

    const musicPlayer = document.createElement('aside');
    musicPlayer.setAttribute('data-music-player', 'true');
    const playerInner = document.createElement('div');
    musicPlayer.appendChild(playerInner);

    const cmdkPanel = document.createElement('div');
    cmdkPanel.setAttribute('data-cmdk-panel', 'true');

    const plainSection = document.createElement('section');
    const heading = document.createElement('h1');
    plainSection.appendChild(heading);

    expect(isInteractiveElementTarget(null)).toBe(false);
    expect(isInteractiveElementTarget(link)).toBe(true);
    expect(isInteractiveElementTarget(nestedSpan)).toBe(true);
    expect(isInteractiveElementTarget(btn)).toBe(true);
    expect(isInteractiveElementTarget(roleBtn)).toBe(true);
    expect(isInteractiveElementTarget(playerInner)).toBe(true);
    expect(isInteractiveElementTarget(cmdkPanel)).toBe(true);
    expect(isInteractiveElementTarget(heading)).toBe(false);
    expect(isInteractiveElementTarget(plainSection)).toBe(false);
  });
});
