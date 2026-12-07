import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const MAIN_ROUTES = ['/', '/about', '/skills', '/projects', '/lab', '/contact'] as const;
const ALL_INSPECTED_ROUTES = [...MAIN_ROUTES, '/404', '/500', '/resume'] as const;

const FORBIDDEN_PLACEHOLDERS = [
  '[DEV_HANDLE]',
  '[YOUR_NAME]',
  '[COMPANY_',
  '[UNIVERSITY_NAME]',
  'dev-handle.dev',
];

function collectDistFiles(dir: string): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectDistFiles(full));
    } else if (/\.(html|js|mjs|css|json|txt)$/i.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

test.describe('Boot Gate, Navigation, Semantics & Placeholder Integrity', () => {
  test('Boot Gate shows on first visit to "/", skips via ESC, and persists via sessionStorage on reload', async ({
    page,
  }) => {
    await page.goto('/');

    const bootGate = page.locator('[data-boot-gate]');
    await expect(bootGate).toBeVisible();
    await expect(bootGate).toHaveAttribute('aria-hidden', 'false');

    // ESC skips immediately
    await page.keyboard.press('Escape');
    await expect(bootGate).toBeHidden();
    await expect(bootGate).toHaveAttribute('data-boot-state', 'dismissed');

    const stored = await page.evaluate(() => window.sessionStorage.getItem('cthanhdev_boot_seen'));
    expect(stored).toBe('1');

    // Reloading "/" must keep boot gate hidden
    await page.reload();
    await expect(bootGate).toBeHidden();
    await expect(page.locator('h1')).toBeVisible();
  });

  test('Navigates across all 6 routes and verifies Mobile Drawer on every page including /404', async ({
    page,
  }, testInfo) => {
    const isMobile = testInfo.project.name === 'mobile-chromium';

    // Start at "/" with boot gate skipped so navigation is unblocked
    await page.goto('/?skip=1');

    if (isMobile) {
      for (const route of [...MAIN_ROUTES, '/404']) {
        await page.goto(route === '/' ? '/?skip=1' : route);

        const toggleBtn = page.locator('[data-mobile-menu-toggle]');
        const drawer = page.locator('[data-mobile-drawer]');

        await expect(toggleBtn).toBeVisible();
        const box = await toggleBtn.boundingBox();
        expect(box).not.toBeNull();
        expect(box!.width).toBeGreaterThanOrEqual(44);
        expect(box!.height).toBeGreaterThanOrEqual(44);

        await toggleBtn.click();
        await expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');
        await expect(drawer).toBeVisible();

        for (const label of ['Home', 'About', 'Skills', 'Projects', 'Blog / Lab', 'Contact']) {
          await expect(drawer.getByRole('link', { name: new RegExp(label, 'i') })).toBeVisible();
        }
        await expect(drawer.getByRole('button', { name: /Cmd\+K/i })).toBeVisible();
        await expect(drawer.getByRole('link', { name: /Resume\.pdf/i })).toBeVisible();

        // Escape closes drawer cleanly
        await page.keyboard.press('Escape');
        await expect(drawer).toBeHidden();
        await expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');
      }
    } else {
      // Desktop navigation through all 6 routes via navbar links
      const nav = page.getByRole('navigation', { name: 'Primary Navigation' });
      const navItems = [
        { label: 'About', url: /\/about$/ },
        { label: 'Skills', url: /\/skills$/ },
        { label: 'Projects', url: /\/projects$/ },
        { label: 'Blog / Lab', url: /\/lab$/ },
        { label: 'Contact', url: /\/contact$/ },
        { label: 'Home', url: /\/$/ },
      ];

      for (const item of navItems) {
        const link = nav.getByRole('link', { name: item.label, exact: true });
        await expect(link).toBeVisible();
        await link.click();
        await expect(page).toHaveURL(item.url);
        await expect(
          nav.getByRole('link', { name: item.label, exact: true }),
        ).toHaveAttribute('aria-current', 'page');
      }
    }
  });

  test('Enforces footer outside <main>, zero console/page errors, zero broken SVGs, and zero placeholders across all routes', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        // Ignore browser's built-in resource status log when intentionally visiting /404 or /500
        if (!text.includes('status of 404') && !text.includes('status of 500')) {
          consoleErrors.push(text);
        }
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    for (const route of ALL_INSPECTED_ROUTES) {
      await page.goto(route === '/' ? '/?skip=1' : route);

      // Global footer must be outside <main>
      await expect(page.locator('body > main')).toHaveCount(1);
      await expect(page.locator('body > main > footer')).toHaveCount(0);
      await expect(page.locator('body > footer')).toBeVisible();
      await expect(page.getByRole('contentinfo')).toHaveCount(1);

      // Zero broken visible SVGs or images
      const svgStats = await page.evaluate(() => {
        const svgs = Array.from(document.querySelectorAll('svg'));
        const brokenSvgs = svgs.filter((svg) => {
          if (typeof svg.checkVisibility === 'function') {
            if (!svg.checkVisibility({ checkVisibilityCSS: true })) return false;
          } else {
            const style = window.getComputedStyle(svg);
            if (style.display === 'none' || style.visibility === 'hidden') return false;
            if (svg.closest('[hidden]')) return false;
          }
          const rect = svg.getBoundingClientRect();
          return rect.width <= 0 || rect.height <= 0;
        });

        const brokenImgs = Array.from(document.querySelectorAll('img')).filter(
          (img) => !img.complete || img.naturalWidth === 0,
        );

        return {
          brokenSvgCount: brokenSvgs.length,
          brokenImgCount: brokenImgs.length,
          bodyText: document.body.innerText,
        };
      });

      expect(svgStats.brokenSvgCount, `Broken SVGs on ${route}`).toBe(0);
      expect(svgStats.brokenImgCount, `Broken IMGs on ${route}`).toBe(0);

      for (const placeholder of FORBIDDEN_PLACEHOLDERS) {
        expect(svgStats.bodyText, `Found placeholder ${placeholder} on ${route}`).not.toContain(
          placeholder,
        );
      }
    }

    expect(consoleErrors, `Console errors: ${consoleErrors.join('; ')}`).toEqual([]);
    expect(pageErrors, `Page errors: ${pageErrors.join('; ')}`).toEqual([]);
  });

  test('Built dist/ output contains zero Stitch placeholders', async () => {
    const distDir = path.resolve(process.cwd(), 'dist');
    const files = collectDistFiles(distDir);
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      for (const placeholder of FORBIDDEN_PLACEHOLDERS) {
        expect(content, `Placeholder ${placeholder} found in ${file}`).not.toContain(placeholder);
      }
    }
  });
});
