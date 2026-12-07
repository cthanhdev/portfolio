import { expect, test } from '@playwright/test';

const TARGET_ROUTES = ['/', '/about', '/projects', '/lab', '/contact'] as const;

test.describe('Persistent SkyBackground, Interactive FX & MiniMusicPlayer', () => {
  test('renders #sky-bg-layer and <canvas data-sky-canvas="true"> full-viewport across core routes with zero console errors', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    const viewport = page.viewportSize()!;

    for (const route of TARGET_ROUTES) {
      await page.goto(route === '/' ? '/?skip=1' : route);

      const bgLayer = page.locator('#sky-bg-layer');
      const canvas = bgLayer.locator('canvas[data-sky-canvas="true"]');

      await expect(bgLayer).toBeAttached();
      await expect(canvas).toBeVisible();

      const bgBox = await bgLayer.boundingBox();
      const canvasBox = await canvas.boundingBox();

      expect(bgBox, `Missing #sky-bg-layer bounding box on ${route}`).not.toBeNull();
      expect(canvasBox, `Missing canvas bounding box on ${route}`).not.toBeNull();

      expect(Math.round(bgBox!.width)).toBe(viewport.width);
      expect(Math.round(bgBox!.height)).toBe(viewport.height);
      expect(Math.round(canvasBox!.width)).toBe(viewport.width);
      expect(Math.round(canvasBox!.height)).toBe(viewport.height);
    }

    expect(consoleErrors, `Console errors: ${consoleErrors.join('; ')}`).toEqual([]);
    expect(pageErrors, `Page errors: ${pageErrors.join('; ')}`).toEqual([]);
  });

  test('Click Telemetry Pulse increments data-pulse-count on empty space without blocking navigation', async ({
    page,
  }) => {
    await page.goto('/?skip=1');

    const bgLayer = page.locator('#sky-bg-layer');
    await expect(bgLayer).toHaveAttribute('data-pulse-count', '0');

    // Find a safe non-interactive point inside main viewport (e.g. Hero H1 text or empty section surface)
    const nonInteractivePoint = await page.evaluate(() => {
      const h1 = document.querySelector('h1');
      if (h1) {
        const rect = h1.getBoundingClientRect();
        return { x: rect.left + Math.min(20, rect.width / 2), y: rect.top + rect.height / 2 };
      }
      return { x: 24, y: 120 };
    });

    await page.mouse.click(nonInteractivePoint.x, nonInteractivePoint.y);
    await expect(bgLayer).toHaveAttribute('data-pulse-count', '1');

    await page.mouse.click(nonInteractivePoint.x + 8, nonInteractivePoint.y + 4);
    await expect(bgLayer).toHaveAttribute('data-pulse-count', '2');

    // Clicking an interactive link/button must navigate normally without incrementing pulse count
    const projectsCta = page.getByRole('link', { name: /Explore Architecture Case Studies/i });
    await projectsCta.click();
    await expect(page).toHaveURL(/\/projects$/);
    await expect(bgLayer).toHaveAttribute('data-pulse-count', '2');
  });

  test('MiniMusicPlayer starts collapsed/STANDBY, expands, plays, switches track, collapses on ESC, and persists PLAYING across Astro View Transitions', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    await page.goto('/?skip=1');

    const player = page.locator('#sky-music-player');
    const consolePanel = page.locator('#sky-music-console');
    const expandBtn = player.locator('[data-player-expand]');
    const statusBadge = player.locator('[data-player-status-badge]');
    const consoleToggleBtn = player.locator('[data-player-console-toggle]');
    const pillToggleBtn = player.locator('[data-player-pill-toggle]');
    const nextBtn = player.locator('[data-player-next]');
    const consoleTrackTitle = player.locator('[data-console-track-title]');
    const pillTrackLabel = player.locator('[data-pill-track-label]');

    // 1. Starts collapsed & STANDBY (no autoplay)
    await expect(player).toBeVisible();
    await expect(consolePanel).toBeHidden();
    await expect(expandBtn).toHaveAttribute('aria-expanded', 'false');
    await expect(statusBadge).toHaveText('STANDBY');
    await expect(pillToggleBtn).toHaveAttribute('aria-label', 'Play ambient audio');
    await expect(pillTrackLabel).toHaveText('01 // NUMB_NUMB');

    // 2. Expand mini console
    await expandBtn.click();
    await expect(expandBtn).toHaveAttribute('aria-expanded', 'true');
    await expect(consolePanel).toBeVisible();
    await expect(consolePanel.getByText('[AUDIO_DECK // SKY_AUDIO]')).toBeVisible();
    await expect(consolePanel.locator('[data-player-volume]')).toBeVisible();

    // 3. Play -> PLAYING
    await consoleToggleBtn.click();
    await expect(statusBadge).toHaveText('PLAYING');
    await expect(pillToggleBtn).toHaveAttribute('aria-label', 'Pause ambient audio');
    await expect(consoleToggleBtn).toHaveAttribute('aria-label', 'Pause ambient audio');

    // 4. Next -> 02 // MING_TIAN_LI_KAI
    await nextBtn.click();
    await expect(consoleTrackTitle).toHaveText('02 // MING_TIAN_LI_KAI');
    await expect(pillTrackLabel).toHaveText('02 // MING_TIAN_LI_KAI');
    await expect(statusBadge).toHaveText('PLAYING');

    // 5. Escape collapses console while staying PLAYING
    await page.keyboard.press('Escape');
    await expect(consolePanel).toBeHidden();
    await expect(expandBtn).toHaveAttribute('aria-expanded', 'false');
    await expect(statusBadge).toHaveText('PLAYING');

    // Verify all 3 MP3 assets are served with HTTP 200
    for (const mp3Path of [
      '/audio/track-01-numb-numb.mp3',
      '/audio/track-02-ming-tian-wo-yao-li-kai.mp3',
      '/audio/track-03-soda-remix.mp3',
    ]) {
      const res = await page.request.head(mp3Path);
      expect(res.status(), `Expected 200 for ${mp3Path}`).toBe(200);
    }

    // Tag persisted DOM instances so we can verify Astro View Transitions kept the exact elements
    await page.evaluate(() => {
      document.getElementById('sky-music-player')?.setAttribute('data-e2e-persisted', 'true');
      document.getElementById('sky-bg-layer')?.setAttribute('data-e2e-persisted', 'true');
    });

    // 6. Navigate from / to /projects via Astro View Transitions link
    await page.getByRole('link', { name: /Explore Architecture Case Studies/i }).click();
    await expect(page).toHaveURL(/\/projects$/);

    // Player & background DOM nodes persisted and playback stayed PLAYING on 02 // MING_TIAN_LI_KAI
    await expect(page.locator('#sky-music-player')).toHaveAttribute('data-e2e-persisted', 'true');
    await expect(page.locator('#sky-bg-layer')).toHaveAttribute('data-e2e-persisted', 'true');
    await expect(statusBadge).toHaveText('PLAYING');
    await expect(pillTrackLabel).toHaveText('02 // MING_TIAN_LI_KAI');
    await expect(consoleTrackTitle).toHaveText('02 // MING_TIAN_LI_KAI');
    await expect(pillToggleBtn).toHaveAttribute('aria-label', 'Pause ambient audio');

    expect(consoleErrors, `Console errors: ${consoleErrors.join('; ')}`).toEqual([]);
    expect(pageErrors, `Page errors: ${pageErrors.join('; ')}`).toEqual([]);
  });

  test('MiniMusicPlayer yields without overlapping or blocking CmdKModal and Mobile Drawer', async ({
    page,
  }, testInfo) => {
    const isMobile = testInfo.project.name === 'mobile-chromium';
    await page.goto('/?skip=1');

    const player = page.locator('#sky-music-player');
    const cmdkModal = page.locator('#cmdk-modal');

    // 1. CmdKModal interaction
    await page.keyboard.press('Control+k');
    await expect(cmdkModal).toBeVisible();
    await expect(player).toHaveAttribute('aria-hidden', 'true');
    await expect(player).toHaveCSS('opacity', '0');
    await expect(player).toHaveCSS('pointer-events', 'none');

    // Close CmdKModal -> player restores
    await page.keyboard.press('Escape');
    await expect(cmdkModal).toBeHidden();
    await expect(player).not.toHaveAttribute('aria-hidden', 'true');
    await expect(player).toHaveCSS('pointer-events', 'auto');

    // 2. Mobile Drawer interaction + no pill overlap with hamburger button
    if (isMobile) {
      const toggleBtn = page.locator('[data-mobile-menu-toggle]');
      const drawer = page.locator('[data-mobile-drawer]');

      const toggleBox = await toggleBtn.boundingBox();
      const playerBox = await player.boundingBox();
      expect(toggleBox).not.toBeNull();
      expect(playerBox).not.toBeNull();

      // Top hamburger and bottom-right music pill must not intersect
      const overlaps =
        toggleBox!.x < playerBox!.x + playerBox!.width &&
        toggleBox!.x + toggleBox!.width > playerBox!.x &&
        toggleBox!.y < playerBox!.y + playerBox!.height &&
        toggleBox!.y + toggleBox!.height > playerBox!.y;
      expect(overlaps).toBe(false);

      await toggleBtn.click();
      await expect(drawer).toBeVisible();
      await expect(player).toHaveAttribute('aria-hidden', 'true');
      await expect(player).toHaveCSS('opacity', '0');
      await expect(player).toHaveCSS('pointer-events', 'none');

      // Drawer links remain clickable and unblocked
      await expect(drawer.getByRole('link', { name: 'Projects' })).toBeVisible();

      await page.keyboard.press('Escape');
      await expect(drawer).toBeHidden();
      await expect(player).not.toHaveAttribute('aria-hidden', 'true');
      await expect(player).toHaveCSS('pointer-events', 'auto');
    }
  });
});
