/**
 * Capture 6 high-signal screenshots into docs/redesign/.
 * Run: SCREENSHOTS=1 npx playwright test e2e/screenshots.spec.ts
 */
import { test } from '@playwright/test';

import { openApp } from '@x10/shared/e2e';

const SUPERVISOR = 'Nadia Kowalski';

test.describe('redesign screenshots', () => {
  test('capture desktop and phone shots', async ({ page }, info) => {
    test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 to capture screenshots.');
    const phone = info.project.name === 'phone';
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
    await openApp(page, '/', SUPERVISOR);
    await page.getByTestId('demo-banner').getByRole('button').first().click().catch(() => undefined);

    if (!phone) {
      // 1. desktop-light-stage
      await page.waitForTimeout(500);
      await page.screenshot({ path: 'docs/redesign/desktop-light-stage.png' });

      // 2. desktop-dark-stage
      await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
      await page.waitForTimeout(500);
      await page.screenshot({ path: 'docs/redesign/desktop-dark-stage.png' });

      // 3. desktop-lens (Slack lens + Today item focused)
      await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Slack/ }).click();
      await page.getByRole('button', { name: /within 15 min of warm-up/ }).first().click();
      await page.waitForTimeout(400);
      await page.screenshot({ path: 'docs/redesign/desktop-lens.png' });

      // 4. desktop-tool (Hut board)
      await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
      await page.getByRole('link', { name: 'Hut board' }).click();
      await page.getByRole('heading', { name: 'Hut board' }).waitFor();
      await page.waitForTimeout(400);
      await page.screenshot({ path: 'docs/redesign/desktop-tool.png', fullPage: true });
    } else {
      // 5. phone-light-stage
      await page.waitForTimeout(500);
      await page.screenshot({ path: 'docs/redesign/phone-light-stage.png' });

      // 6. phone-dark-stage
      await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
      await page.waitForTimeout(500);
      await page.screenshot({ path: 'docs/redesign/phone-dark-stage.png' });
    }
  });
});
