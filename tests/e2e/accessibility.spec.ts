import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const AUDIT_ROUTES = [
  '/?skip=1',
  '/about',
  '/skills',
  '/projects',
  '/projects/spring-edge-gateway',
  '/projects/enterprise-core-banking-sync',
  '/lab',
  '/lab/lab-04-postgres-wal-bloat',
  '/contact',
  '/resume',
] as const;

test.describe('WCAG 2.1 AA Accessibility Scan', () => {
  for (const route of AUDIT_ROUTES) {
    test(`has zero WCAG 2.1 AA violations on ${route}`, async ({ page }) => {
      await page.goto(route);

      // Scroll through page so onScroll reveal animations settle at opacity: 1 before color-contrast scan
      await page.evaluate(async () => {
        const step = Math.max(300, Math.floor(window.innerHeight * 0.8));
        for (let y = 0; y <= document.body.scrollHeight; y += step) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 80));
        }
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(700);

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();

      expect(
        results.violations,
        `Axe violations on ${route}: ${JSON.stringify(results.violations, null, 2)}`,
      ).toEqual([]);
    });
  }
});

test.describe('prefers-reduced-motion: reduce', () => {
  test.use({ reducedMotion: 'reduce' });

  test('bypasses Boot Gate and keeps all animated elements visible at opacity: 1', async ({
    page,
  }) => {
    await page.goto('/');

    // Boot gate must not block content on fresh session when reduced motion is enabled
    const bootGate = page.locator('[data-boot-gate]');
    await expect(bootGate).toBeHidden();

    // Hero heading, KPIs, stagger grid items, and footer remain visible at opacity: 1
    const heading = page.locator('h1[data-split-heading]');
    await expect(heading).toBeVisible();
    await expect(heading).toHaveCSS('opacity', '1');

    const kpiCount = await page.locator('[data-counter]').count();
    expect(kpiCount).toBeGreaterThanOrEqual(3);
    for (let i = 0; i < kpiCount; i++) {
      await expect(page.locator('[data-counter]').nth(i)).toBeVisible();
    }

    const staggerItems = page.locator('[data-stagger-item]');
    const itemCount = await staggerItems.count();
    expect(itemCount).toBeGreaterThan(0);
    for (let i = 0; i < itemCount; i++) {
      await expect(staggerItems.nth(i)).toHaveCSS('opacity', '1');
    }

    await expect(page.locator('body > footer')).toBeVisible();
  });
});
