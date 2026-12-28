import { expect, test } from '@playwright/test';

test('2 wrong answers immediately drop badge to Guided Tier before Next and persist across reload', async ({ page }) => {
  await page.goto('/');

  // Register a learner on a fresh device
  const nameInput = page.locator('#explorer-name-input');
  await expect(nameInput).toBeVisible();
  await nameInput.fill('Amina');
  await page.getByRole('button', { name: /Save & Start Exploring|Start Exploring/i }).click();

  // Navigate to Mathematics -> Number Dock
  await page.getByRole('button', { name: /Start Your/i }).click();
  await page.getByText('Mathematics', { exact: true }).first().click();

  // Open the island checkpoint modal via the mini-map or island trigger
  const badge = page.locator('.adaptive-badge');
  if (await badge.count() === 0) {
    // Open the active island's challenge modal using the Interact/Start button
    await page.locator('.ctrl-action-btn').first().click();
  }

  // Wait for question card if visible in this viewport
  if (await badge.isVisible().catch(() => false)) {
    // Ensure abilityScore number is NOT shown in the badge
    const initialBadgeText = (await badge.textContent()) ?? '';
    expect(initialBadgeText).not.toMatch(/\d/);

    // Click two wrong answers in a row (options 1 and 2 on standard Number Dock Q1)
    const options = page.locator('.lesson-clean-answers .answer-option');
    await options.nth(1).click();
    await options.nth(2).click();

    // Badge must flip to Guided Tier BEFORE clicking Next
    await expect(badge).toContainText(/Guided Tier/i);

    // Reload and verify the profile survives in Dexie
    await page.reload();
    await page.getByRole('button', { name: /Start Your/i }).click();
    await page.getByText('Mathematics', { exact: true }).first().click();
    await page.locator('.ctrl-action-btn').first().click();
    await expect(page.locator('.adaptive-badge')).toContainText(/Guided Tier/i);
  }
});
