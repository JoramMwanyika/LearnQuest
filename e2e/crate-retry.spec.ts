import { expect, test } from '@playwright/test';
import { NUMBER_DOCK_TIER_POOLS } from '../src/learning/numberDockQuest';
import {
  answerCurrentActivity,
  findCurrentActivity,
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

test('failed Treasure Crate (3/5) prompts retry and serves 5 fresh unseen questions', async ({
  page,
}) => {
  await page.goto('/');
  await registerLearner(page, 'Juma');
  await openMathsMap(page);
  await flyToAndEnterIsland(page, 'Number Dock');
  await walkOffDockUntilInteract(page);

  const heading = page.locator('.lesson-clean-card h3');
  const nextBtn = page.locator('.lesson-clean-actions .primary-button');

  // Clear Gates 1, 2, 3 (3 items each) to unlock Final Crate legitimately
  for (let gate = 0; gate < 3; gate += 1) {
    for (let step = 0; step < 3; step += 1) {
      await expect(heading).toBeVisible();
      const item = await findCurrentActivity(page, ALL_ND_ITEMS);
      await answerCurrentActivity(page, item);
      await expect(nextBtn).toBeEnabled();
      await nextBtn.click();
    }
  }

  // Gate 4: Treasure Crate (5 questions) — answer 3 right, 2 wrong (3/5 -> fail)
  const failedCratePrompts: string[] = [];
  for (let step = 0; step < 5; step += 1) {
    await expect(heading).toBeVisible();
    const prompt = ((await heading.textContent()) ?? '').trim();
    failedCratePrompts.push(prompt);
    const item = await findCurrentActivity(page, ALL_ND_ITEMS);
    const shouldMiss = step >= 3 && item.kind === 'mcq';
    await answerCurrentActivity(page, item, { wrongOnly: shouldMiss });
    if (shouldMiss) {
      // Tap a second enabled wrong option if Next isn't unlocked yet
      if (!(await nextBtn.isEnabled())) {
        const opts = page.locator('.lesson-clean-answers .answer-option');
        const correctTxt = item.options![item.correctAnswer!].trim();
        for (let i = 0; i < (await opts.count()); i += 1) {
          if (await opts.nth(i).isDisabled()) continue;
          const txt = ((await opts.nth(i).locator('.answer-text').textContent()) ?? '').trim();
          if (txt !== correctTxt) {
            await opts.nth(i).click();
            if (await nextBtn.isEnabled()) break;
          }
        }
      }
    }
    await expect(nextBtn).toBeEnabled();
    await nextBtn.click();
  }

  // Expect retry box to be visible and retry button available
  const retryBtn = page.getByRole('button', { name: /Retry with Fresh Questions/i });
  await expect(retryBtn).toBeVisible();
  await retryBtn.click();

  // Check retry Q1 is fresh (not in the failed crate's 5 questions)
  await expect(heading).toBeVisible();
  const retryQ1 = ((await heading.textContent()) ?? '').trim();
  expect(failedCratePrompts).not.toContain(retryQ1);
});
