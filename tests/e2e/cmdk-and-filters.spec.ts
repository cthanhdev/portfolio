import { expect, test } from '@playwright/test';

test.describe('Cmd+K Palette, Client Filters, Empty States & Skeletons', () => {
  test('Cmd+K opens via Ctrl+K, filters spring/postgres, navigates via ArrowDown+Enter, closes on ESC, and replays Intro', async ({
    page,
  }) => {
    await page.goto('/?skip=1');

    const modal = page.locator('[data-cmdk-modal]');
    const input = page.locator('[data-cmdk-input]');
    const results = page.locator('[data-cmdk-results]');

    await expect(modal).toBeHidden();

    // Open with Ctrl+K
    await page.keyboard.press('Control+k');
    await expect(modal).toBeVisible();
    await expect(input).toBeFocused();

    // Search "spring"
    await input.fill('spring');
    await expect(results.getByText('Spring Boot', { exact: true })).toBeVisible();
    await expect(results.getByText(/Spring Edge Gateway/i)).toBeVisible();

    // Search "postgres"
    await input.fill('postgres');
    await expect(results.getByText('PostgreSQL', { exact: true })).toBeVisible();

    // ArrowDown moves selection to item index 1 (PostgreSQL -> /skills?q=PostgreSQL), Enter navigates
    const firstOption = results.locator('[data-cmdk-item]').nth(0);
    const secondOption = results.locator('[data-cmdk-item]').nth(1);
    await expect(firstOption).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowDown');
    await expect(secondOption).toHaveAttribute('aria-selected', 'true');
    await expect(secondOption).toContainText('PostgreSQL');

    await page.keyboard.press('Enter');
    await expect(modal).toBeHidden();
    await expect(page).toHaveURL(/\/skills\?q=PostgreSQL/);

    // Open again and close with Escape
    await page.keyboard.press('Control+k');
    await expect(modal).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden();

    // Replay Intro Boot Gate action from "/"
    await page.goto('/?skip=1');
    await page.keyboard.press('Control+k');
    await expect(modal).toBeVisible();
    await input.fill('Replay Intro');
    await expect(results.getByText('Replay Intro Boot Gate')).toBeVisible();
    await page.keyboard.press('Enter');

    const bootGate = page.locator('[data-boot-gate]');
    await expect(bootGate).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(bootGate).toBeHidden();
  });

  test('Skills Matrix filters by category and keyword, shows EmptyState, resets filters, and supports ?skeleton=1', async ({
    page,
  }) => {
    await page.goto('/skills');

    const cards = page.locator('[data-skill-card]');
    const emptyState = page.locator('#skills-empty-state');
    const countIndicator = page.locator('#skills-count-indicator');
    const searchInput = page.locator('#skills-search-input');

    await expect(cards).toHaveCount(12);
    await expect(countIndicator).toContainText('SHOWING 12 / 12 MODULES');

    // Filter by category pill
    await page.locator('[data-skill-filter="Data & Messaging"]').click();
    await expect(countIndicator).toContainText('SHOWING 5 / 12 MODULES');

    // Filter by keyword
    await searchInput.fill('Kafka');
    await expect(countIndicator).toContainText('SHOWING 1 / 12 MODULES');
    await expect(page.locator('[data-skill-card]:not(.hidden)')).toContainText('Apache Kafka');

    // No-match empty state + Reset Filters
    await searchInput.fill('nonexistent-tech-xyz');
    await expect(countIndicator).toContainText('SHOWING 0 / 12 MODULES');
    await expect(emptyState).toBeVisible();

    await page.locator('#skills-reset-btn').click();
    await expect(emptyState).toBeHidden();
    await expect(countIndicator).toContainText('SHOWING 12 / 12 MODULES');

    // Skeleton preview state
    await page.goto('/skills?skeleton=1');
    await expect(page.locator('#skills-skeleton-state')).toBeVisible();
    await expect(page.locator('#skills-grid')).toBeHidden();
  });

  test('Projects Archive filters by NDA/category/search, shows EmptyState, resets, and supports ?skeleton=1', async ({
    page,
  }) => {
    await page.goto('/projects');

    const visibleCards = page.locator('[data-project-card]:not(.hidden)');
    const emptyState = page.locator('#projects-empty-state');
    const searchInput = page.locator('#projects-search');

    await expect(visibleCards).toHaveCount(4);

    // Filter Enterprise NDA
    await page.locator('[data-project-filter="nda"]').click();
    await expect(visibleCards).toHaveCount(1);
    await expect(visibleCards.first()).toContainText('SYSTEM_04');

    // Empty state + Reset
    await searchInput.fill('no-such-architecture-xyz');
    await expect(visibleCards).toHaveCount(0);
    await expect(emptyState).toBeVisible();

    await page.locator('#projects-reset-btn').click();
    await expect(emptyState).toBeHidden();
    await expect(visibleCards).toHaveCount(4);

    // Skeleton preview
    await page.goto('/projects?skeleton=1');
    await expect(page.locator('#projects-skeleton-grid')).toBeVisible();
    await expect(page.locator('#projects-bento-grid')).toBeHidden();
  });

  test('Lab Feed filters by category/search, shows EmptyState, resets, and supports ?skeleton=1', async ({
    page,
  }) => {
    await page.goto('/lab');

    const visibleCards = page.locator('[data-lab-card]:not(.hidden)');
    const emptyState = page.locator('#lab-empty-state');
    const searchInput = page.locator('#lab-search');

    await expect(visibleCards).toHaveCount(4);

    // Filter by Postmortems
    await page.locator('[data-lab-filter="Postmortems"]').click();
    await expect(visibleCards).toHaveCount(1);
    await expect(visibleCards.first()).toContainText('Docker');

    // Empty state + Reset
    await searchInput.fill('impossible-query-xyz');
    await expect(visibleCards).toHaveCount(0);
    await expect(emptyState).toBeVisible();

    await page.locator('#lab-reset-btn').click();
    await expect(emptyState).toBeHidden();
    await expect(visibleCards).toHaveCount(4);

    // Skeleton preview
    await page.goto('/lab?skeleton=1');
    await expect(page.locator('#lab-skeleton-container')).toBeVisible();
    await expect(page.locator('#lab-archive-grid')).toBeHidden();
  });
});
