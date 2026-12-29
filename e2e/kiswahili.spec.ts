import { expect, test } from '@playwright/test';
import { NUMBER_DOCK_TIER_POOLS } from '../src/learning/numberDockQuest';
import {
  findItemByPrompt,
  flyToAndEnterIsland,
  openMathsMap,
  registerLearner,
  walkOffDockUntilInteract,
} from './helpers';

const ALL_ND_ITEMS = [
  ...NUMBER_DOCK_TIER_POOLS.gentle,
  ...NUMBER_DOCK_TIER_POOLS.standard,
  ...NUMBER_DOCK_TIER_POOLS.challenge,
];

test('Kiswahili mode translates all gate labels, mode pills, buttons, adaptive badge, and hints with no stray English', async ({
  page,
}) => {
  await page.goto('/');
  await registerLearner(page, 'Neema');

  await openMathsMap(page);
  await flyToAndEnterIsland(page, 'Number Dock');

  // Switch language to Kiswahili via Settings gear
  await page.locator('.settings-gear-btn').last().click();
  await page.getByRole('button', { name: /Kiswahili/i }).click();
  await expect(page.locator('.ctrl-action-btn', { hasText: /Ramani/i })).toBeVisible({
    timeout: 10_000,
  });

  await walkOffDockUntilInteract(page);

  const trailText = ((await page.locator('.quest-trail').textContent()) ?? '').trim();
  expect(trailText).toMatch(/Lango la Njia/i);
  expect(trailText).toMatch(/Taa 3/i);
  expect(trailText).not.toMatch(/Trail Gate|Light 3 lanterns|Puzzle Ruins|Guardian Bridge|Treasure Crate/i);

  const modePills = ((await page.locator('.mode-switch-pills').textContent()) ?? '').trim();
  expect(modePills).toMatch(/Soma/i);
  expect(modePills).toMatch(/Mazoezi/i);
  expect(modePills).toMatch(/Marudio/i);
  expect(modePills).not.toMatch(/\b(Study|Practice|Revision)\b/i);

  await expect(page.locator('.lesson-chip-btn', { hasText: /Sikiliza/i })).toBeVisible();
  await expect(page.locator('.lesson-chip-btn', { hasText: /^Listen$/i })).toHaveCount(0);

  const badgeText = ((await page.locator('.adaptive-badge').textContent()) ?? '').trim();
  expect(badgeText).not.toMatch(/Standard Tier|Guided Tier|Challenge Tier/i);

  // Trigger a wrong answer and confirm the hint appears in Kiswahili
  const prompt = ((await page.locator('.lesson-clean-card h3').textContent()) ?? '').trim();
  const item = findItemByPrompt(ALL_ND_ITEMS, prompt);
  const optionButtons = page.locator('.lesson-clean-answers .answer-option');
  for (let i = 0; i < (await optionButtons.count()); i += 1) {
    const txt = ((await optionButtons.nth(i).locator('.answer-text').textContent()) ?? '').trim();
    const origIdx = item.optionsSw!.findIndex(o => o.trim() === txt);
    if (origIdx !== item.correctAnswer) {
      await optionButtons.nth(i).click();
      break;
    }
  }
  const hintBox = page.locator('.lesson-clean-hint p');
  await expect(hintBox).toBeVisible();
  const hintText = ((await hintBox.textContent()) ?? '').trim();
  expect(hintText.length).toBeGreaterThan(5);
  expect(hintText).not.toMatch(/Nice try! Check the hint/i);
});
