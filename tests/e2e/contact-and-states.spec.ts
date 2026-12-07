import { expect, test } from '@playwright/test';

test.describe('Contact Flows, NDA Walkthrough, Lab States, Error Routes & Offline Mode', () => {
  test('Contact form shows Validation Error (#B42318) on empty submit, then Sending -> Success receipt on valid POST /api/contact', async ({
    page,
  }) => {
    await page.goto('/contact');

    // 1. Empty submit triggers Validation Error state
    await page.locator('#contact-submit-btn').click();
    const errorAlert = page.locator('#contact-error-alert');
    await expect(errorAlert).toBeVisible();

    const nameInput = page.locator('#contact-name');
    await expect(nameInput).toHaveAttribute('aria-invalid', 'true');
    const borderColor = await nameInput.evaluate(
      (el) => window.getComputedStyle(el).borderColor,
    );
    expect(borderColor).toBe('rgb(180, 35, 24)'); // #B42318
    await expect(page.locator('#error-name')).toBeVisible();
    await expect(page.locator('#error-email')).toBeVisible();
    await expect(page.locator('#error-subject')).toBeVisible();
    await expect(page.locator('#error-message')).toBeVisible();

    // 2. Intercept /api/contact briefly to observe Sending state while hitting real endpoint
    await page.route('**/api/contact', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 180));
      await route.continue();
    });

    await page.locator('#contact-topic').selectOption('hiring');
    await nameInput.fill('QA Verifier');
    await page.locator('#contact-email').fill('qa.verifier@example.com');
    await page.locator('#contact-subject').fill('Backend Architecture Role Verification');
    await page
      .locator('#contact-message')
      .fill('Testing the full Sending to Success receipt flow against the real /api/contact endpoint.');

    const submitBtn = page.locator('#contact-submit-btn');
    await submitBtn.click();

    // Sending state
    await expect(submitBtn).toBeDisabled();
    await expect(page.locator('#contact-submit-label')).toHaveText('Transmitting Payload...');

    // Success receipt state
    const successPanel = page.locator('#contact-success-panel');
    await expect(successPanel).toBeVisible();
    await expect(page.locator('#receipt-dispatch-id')).toContainText(/^msg_[a-f0-9]+$/);
    await expect(page.locator('#receipt-topic')).toHaveText('hiring');

    // Reset back to form
    await page.locator('#contact-reset-btn').click();
    await expect(successPanel).toBeHidden();
    await expect(page.locator('#contact-form')).toBeVisible();
  });

  test('NDA Case Study renders NDA disclosure & pre-fills /contact via walkthrough CTA', async ({
    page,
  }) => {
    await page.goto('/projects/enterprise-core-banking-sync');

    await expect(page.getByText('Source Code Restricted Under Employer NDA')).toBeVisible();
    await expect(page.getByRole('button', { name: /Private Enterprise Repo \(NDA\)/i })).toBeDisabled();
    await expect(page.getByText('[SANITIZED_TOPOLOGY]')).toBeVisible();

    await page.getByRole('link', { name: /Request Live Technical Walkthrough/i }).click();
    await expect(page).toHaveURL(/\/contact\?topic=walkthrough&project=enterprise-core-banking-sync/);
    await expect(page.locator('#contact-topic')).toHaveValue('walkthrough');
    await expect(page.locator('#contact-subject')).toHaveValue(
      /Technical Walkthrough Request: enterprise core banking sync/i,
    );
  });

  test('Lab Detail shows reading progress bar, Copy Snippet -> Copied!, and ?error=1 Retry UI', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/lab/lab-04-postgres-wal-bloat');

    const progressBar = page.locator('[data-reading-progress]');
    await expect(progressBar).toBeAttached();

    // Scroll down and check reading progress updates
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
    await expect
      .poll(async () => {
        const transform = await progressBar.evaluate((el) => el.style.transform);
        const match = transform.match(/scaleX\(([^)]+)\)/);
        return match ? Number(match[1]) : 0;
      })
      .toBeGreaterThan(0);

    // Copy Snippet -> Copied!
    const copyBtn = page.getByRole('button', { name: 'Copy Snippet' }).first();
    await expect(copyBtn).toBeVisible();
    await copyBtn.click();
    await expect(page.getByRole('button', { name: 'Copied!' }).first()).toBeVisible();

    // ?error=1 Retry UI
    await page.goto('/lab/lab-04-postgres-wal-bloat?error=1');
    await expect(page.locator('#lab-error-state')).toBeVisible();
    await expect(page.locator('#lab-article-shell')).toBeHidden();
    await expect(page.getByText('HTTP 503 · STREAM_READ_FAULT')).toBeVisible();

    await page.locator('#lab-retry-btn').click();
    await expect(page).toHaveURL(/\/lab\/lab-04-postgres-wal-bloat$/);
    await expect(page.locator('#lab-article-shell')).toBeVisible();
  });

  test('System routes /404, /500, /resume, and /resume.pdf (200) render properly', async ({
    page,
    request,
  }) => {
    await page.goto('/404');
    await expect(page.getByText('ERR_404 // ROUTE_UNRESOLVED')).toBeVisible();
    await expect(page.locator('#not-found-curl-log')).toContainText('404 NOT FOUND');

    await page.goto('/500');
    await expect(page.getByText('HTTP 500 · EDGE_RUNTIME_FAULT')).toBeVisible();
    await expect(page.getByText('tr_cthanh_edge_500_recovery')).toBeVisible();

    await page.goto('/resume');
    await expect(page.getByText('CV.SPEC // PRINT_READY')).toBeVisible();
    await expect(page.locator('#resume-print-btn')).toBeVisible();

    const pdfRes = await request.get('/resume.pdf');
    expect(pdfRes.status()).toBe(200);
    expect(pdfRes.headers()['content-type']).toContain('application/pdf');
    const pdfBytes = await pdfRes.body();
    expect(pdfBytes.subarray(0, 5).toString('ascii')).toBe('%PDF-');
  });

  test('Offline mode (?offline=1) shows banner, OFFLINE CACHE pill, disables network controls, and recovers on Reconnect', async ({
    page,
  }) => {
    await page.goto('/contact?offline=1');

    const banner = page.locator('[data-offline-banner]');
    await expect(banner).toBeVisible();
    await expect(banner).toContainText('CONNECTION LOST — VIEWING CACHED PORTFOLIO SNAPSHOT');

    // Navbar / drawer pills show OFFLINE CACHE
    await expect(page.locator('[data-network-status-label]').first()).toHaveText('OFFLINE CACHE');

    // Network-dependent submit button is disabled and marked REQUIRES NETWORK
    const submitBtn = page.locator('#contact-submit-btn');
    await expect(submitBtn).toBeDisabled();
    await expect(submitBtn).toHaveAttribute('aria-disabled', 'true');
    await expect(page.locator('[data-offline-requires-badge]')).toHaveText('REQUIRES NETWORK');

    // Reconnect restores AVAILABLE state
    await page.locator('[data-offline-reconnect]').click();
    await expect(banner).toBeHidden();
    await expect(submitBtn).toBeEnabled();
    await expect(page.locator('[data-offline-requires-badge]')).toHaveCount(0);
  });
});
