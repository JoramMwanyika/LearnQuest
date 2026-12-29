import { expect, test } from '@playwright/test';
import { NUMBER_DOCK_TIER_POOLS } from '../src/learning/numberDockQuest';
import {
  answerCurrentActivity,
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

test('loads once, goes offline, reloads, and plays Trail Gate without internet', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await registerLearner(page, 'Sifa');

  // Wait for the service worker to register & become ready (Wait up to 15s)
  const swActive = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    const reg = await navigator.serviceWorker.ready;
    return Boolean(reg.active);
  });
  // Vite dev server does not run Workbox SW, so assert when running on preview build
  if (process.env.CI || page.url().includes('4173')) {
    expect(swActive).toBe(true);
  }

  // Go completely offline and reload the app
  await context.setOffline(true);
  await page.reload();

  // App shell and local profile must still load cleanly offline
  await openMathsMap(page);
  await flyToAndEnterIsland(page, 'Number Dock');
  await walkOffDockUntilInteract(page);

  const heading = page.locator('.lesson-clean-card h3');
  await expect(heading).toBeVisible();
  const prompt = ((await heading.textContent()) ?? '').trim();
  const item = findItemByPrompt(ALL_ND_ITEMS, prompt);

  // Answer wrongly first (hint must appear offline), then rightly
  await answerCurrentActivity(page, item, { wrongFirst: true });
  await expect(page.locator('.lesson-clean-hint')).toBeVisible();
  const nextBtn = page.locator('.lesson-clean-actions .primary-button');
  await expect(nextBtn).toBeEnabled();
  await nextBtn.click();

  // Restore online status cleanly
  await context.setOffline(false);
});
