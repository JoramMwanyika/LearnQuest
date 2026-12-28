import { expect, test } from '@playwright/test';
import { NUMBER_DOCK_TIER_POOLS } from '../src/learning/numberDockQuest';

const ALL_ND_ITEMS = [
  ...NUMBER_DOCK_TIER_POOLS.gentle,
  ...NUMBER_DOCK_TIER_POOLS.standard,
  ...NUMBER_DOCK_TIER_POOLS.challenge,
];

function findItemByPrompt(promptText: string) {
  const clean = promptText.trim();
  const match = ALL_ND_ITEMS.find(
    item => item.prompt.trim() === clean || item.promptSw.trim() === clean
  );
  if (!match) {
    throw new Error(`Prompt not found in NUMBER_DOCK_TIER_POOLS: "${clean}"`);
  }
  return match;
}

const GENTLE_PROMPTS = new Set(NUMBER_DOCK_TIER_POOLS.gentle.map(q => q.prompt.trim()));

test('2 wrong answers drop badge to Guided immediately, next TWO questions are Guided, and state persists on reload', async ({ page }) => {
  await page.goto('/');

  // Register a learner on a fresh device
  const nameInput = page.locator('#explorer-name-input');
  await expect(nameInput).toBeVisible();
  await nameInput.fill('Amina');
  await page.getByRole('button', { name: /Save & Start Exploring/i }).click();

  // Navigate to Mathematics -> Number Dock
  await page.getByRole('button', { name: /Start Your/i }).click();
  await page.getByText('Mathematics', { exact: true }).first().click();

  // Click Alight in sailing mode to fly onto Number Dock
  const actionBtn = page.locator('.ctrl-action-btn').first();
  await expect(actionBtn).toBeVisible();
  await actionBtn.click();
  await expect(page.locator('.ctrl-action-btn', { hasText: /Sail Map/i })).toBeVisible({ timeout: 10_000 });

  // Step off the dock so the primary action button becomes Interact (not Board Sailboat), then open the Trail Gate modal
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(700);
  await page.keyboard.up('ArrowRight');
  await expect(actionBtn).not.toContainText(/Board Sailboat/i, { timeout: 5_000 });
  await actionBtn.click();

  // Strictly assert the adaptive badge is visible and contains NO abilityScore number
  const badge = page.locator('.adaptive-badge');
  await expect(badge).toBeVisible();
  const initialBadgeText = (await badge.textContent()) ?? '';
  expect(initialBadgeText).toMatch(/Standard Tier/i);
  expect(initialBadgeText).not.toMatch(/\d/);

  // Read Q1 prompt and identify which displayed options are WRONG
  const questionHeading = page.locator('.lesson-clean-card h3');
  await expect(questionHeading).toBeVisible();
  const q1Prompt = (await questionHeading.textContent()) ?? '';
  const q1Item = findItemByPrompt(q1Prompt);
  const q1CorrectText = q1Item.options![q1Item.correctAnswer!].trim();

  const optionButtons = page.locator('.lesson-clean-answers .answer-option');
  const count = await optionButtons.count();
  const wrongIndices: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const text = ((await optionButtons.nth(i).locator('.answer-text').textContent()) ?? '').trim();
    if (text !== q1CorrectText) wrongIndices.push(i);
  }
  expect(wrongIndices.length).toBeGreaterThanOrEqual(2);

  // Pick two WRONG answers on Q1
  await optionButtons.nth(wrongIndices[0]).click();
  await optionButtons.nth(wrongIndices[1]).click();

  // Badge MUST flip to Guided Tier BEFORE clicking Next
  await expect(badge).toContainText(/Guided Tier/i);
  expect((await badge.textContent()) ?? '').not.toMatch(/\d/);

  // Advance to Q2 -> must be from the Guided (`gentle`) pool
  const nextBtn = page.locator('.lesson-clean-actions .primary-button');
  await expect(nextBtn).toBeEnabled();
  await nextBtn.click();

  const q2Prompt = ((await questionHeading.textContent()) ?? '').trim();
  expect(GENTLE_PROMPTS.has(q2Prompt)).toBe(true);

  // Answer Q2 correctly so we can advance to Q3
  const q2Item = findItemByPrompt(q2Prompt);
  const q2CorrectText = q2Item.options![q2Item.correctAnswer!].trim();
  for (let i = 0; i < (await optionButtons.count()); i += 1) {
    const text = ((await optionButtons.nth(i).locator('.answer-text').textContent()) ?? '').trim();
    if (text === q2CorrectText) {
      await optionButtons.nth(i).click();
      break;
    }
  }
  await expect(nextBtn).toBeEnabled();
  await nextBtn.click();

  // Q3 -> MUST also be from the Guided (`gentle`) pool
  const q3Prompt = ((await questionHeading.textContent()) ?? '').trim();
  expect(GENTLE_PROMPTS.has(q3Prompt)).toBe(true);

  // Reload page and confirm Guided Tier persisted in Dexie
  await page.reload();
  await page.getByRole('button', { name: /Start Your/i }).click();
  await page.getByText('Mathematics', { exact: true }).first().click();
  const reloadActionBtn = page.locator('.ctrl-action-btn').first();
  await expect(reloadActionBtn).toBeVisible();
  await reloadActionBtn.click();
  await expect(page.locator('.ctrl-action-btn', { hasText: /Sail Map/i })).toBeVisible({ timeout: 10_000 });
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(700);
  await page.keyboard.up('ArrowRight');
  await expect(reloadActionBtn).not.toContainText(/Board Sailboat/i, { timeout: 5_000 });
  await reloadActionBtn.click();
  await expect(page.locator('.adaptive-badge')).toBeVisible();
  await expect(page.locator('.adaptive-badge')).toContainText(/Guided Tier/i);
});
