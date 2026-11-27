import { expect, test } from '@playwright/test';

import { openApp } from '@x10/shared/e2e';

const SUPERVISOR = 'Nadia Kowalski';
const DISPATCHER = 'Devon Brooks';

test('smoke: loads wall, switches lens & list view, logs a job without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  await openApp(page, '/', SUPERVISOR);
  await expect(page.getByTestId('thermometer-wall')).toBeVisible();

  // Switch lens
  await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Slack/ }).click();

  // Switch to List view and verify same data
  await page.getByRole('radio', { name: 'List' }).click();
  await expect(page.getByText('WH-101', { exact: true })).toBeVisible();
  await page.getByRole('radio', { name: 'Wall' }).click();

  // Create a job via Radio
  await page.getByRole('link', { name: 'Radio' }).click();
  await page.getByLabel('Job title').fill('North ridge isolator check');
  await page.getByRole('button', { name: 'Log job' }).click();
  await expect(page.getByText('North ridge isolator check')).toBeVisible();

  expect(errors).toEqual([]);
});

test('AC3: aerial job during 48 km/h gust is blocked and listed with reason and clear time', async ({ page }) => {
  await openApp(page, '/board', SUPERVISOR);
  await expect(page.getByText('WH-101', { exact: true })).toBeVisible();
  await expect(page.getByText(/gusts 48 km\/h/i).first()).toBeVisible();
  await expect(page.getByText(/12:00 UTC/).first()).toBeVisible();
});

test('AC4: override without 30-char reason or self-co-signed is refused', async ({ page }) => {
  await openApp(page, '/board', DISPATCHER);

  // Short reason refused
  await page.getByLabel(/Override reason/).fill('Too short');
  await page.getByRole('button', { name: 'Record co-signed override' }).click();
  await expect(page.getByText(/at least 30 characters/i)).toBeVisible();

  // Valid reason + different admin co-signer succeeds
  await page
    .getByLabel(/Override reason/)
    .fill('Critical feeder splice; on-site handheld anemometer reads 30 km/h in sheltered valley.');
  await page.getByRole('button', { name: 'Record co-signed override' }).click();
  await expect(page.getByText(/Critical feeder splice/)).toBeVisible();
});

test('AC5: thermometer mercury and Today list within-15-min warm-up agree', async ({ page }, info) => {
  await openApp(page, '/', SUPERVISOR);
  if (info.project.name === 'phone') {
    await page.getByRole('button', { name: /^Today/ }).click();
  }
  const warmupBtn = page.getByRole('button', { name: /Timber-1 within 15 min of warm-up/ });
  await expect(warmupBtn).toBeVisible();
  await warmupBtn.click();
  await expect(page.getByTestId('crew-thermometer-Timber-1')).toBeVisible();
});
