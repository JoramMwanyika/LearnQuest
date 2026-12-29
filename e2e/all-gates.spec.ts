import { expect, test } from '@playwright/test';
import {
  MATHS_ISLAND_CONFIGS,
  answerCurrentActivity,
  findCurrentActivity,
  flyToAndEnterIsland,
  openMathsMap,
  registerLearner,
  seedXp,
  walkOffDockUntilInteract,
} from './helpers';

test.describe('All 4 gates across all 6 Grade 7 Maths islands (phone viewport 390×844)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const island of MATHS_ISLAND_CONFIGS) {
    test(`${island.name}: clears all 4 gates (wrong→right on mcq, order, match, short-problem) and opens crate with no overflow`, async ({
      page,
    }) => {
      test.setTimeout(90_000);
      await page.goto('/');
      await registerLearner(page, 'Amani', { dismissPortraitPrompt: true });

      if (island.xpRequired > 0) {
        await seedXp(page, island.xpRequired + 20);
        await page.reload();
        const portraitBtn = page.getByRole('button', { name: /Continue in portrait|Endelea wima/i });
        await expect(portraitBtn).toBeVisible({ timeout: 5_000 });
        await portraitBtn.click();
      }

      await openMathsMap(page);
      const mapPortraitBtn = page.getByRole('button', { name: /Continue in portrait|Endelea wima/i });
      if (await mapPortraitBtn.isVisible().catch(() => false)) {
        await mapPortraitBtn.click();
      }
      await flyToAndEnterIsland(page, island.name);
      await walkOffDockUntilInteract(page);

      const heading = page.locator('.lesson-clean-card h3');
      const nextBtn = page.locator('.lesson-clean-actions .primary-button');

      // Verify no horizontal overflow at phone width
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
      );
      expect(hasOverflow, `Horizontal overflow detected on ${island.name} at 390×844`).toBe(false);

      // Gate 1: Trail Gate (3 mcq — wrong first on Q1)
      for (let s = 0; s < 3; s += 1) {
        await expect(heading).toBeVisible();
        const item = await findCurrentActivity(page, island.items);
        expect(item.kind).toBe('mcq');
        await answerCurrentActivity(page, item, { wrongFirst: s === 0 });
        await expect(nextBtn).toBeEnabled();
        await nextBtn.click();
      }

      // Gate 2: Puzzle Ruins (order, match, short-problem — wrong first on EACH type!)
      const expectedKinds: Array<'order' | 'match' | 'short-problem'> = [
        'order',
        'match',
        'short-problem',
      ];
      for (let s = 0; s < 3; s += 1) {
        await expect(heading).toBeVisible();
        const item = await findCurrentActivity(page, island.items);
        expect(item.kind).toBe(expectedKinds[s]);
        await answerCurrentActivity(page, item, { wrongFirst: true });
        await expect(nextBtn).toBeEnabled();
        await nextBtn.click();
      }

      // Gate 3: Guardian Bridge (2 mcq + 1 short-problem)
      for (let s = 0; s < 3; s += 1) {
        await expect(heading).toBeVisible();
        const item = await findCurrentActivity(page, island.items);
        await answerCurrentActivity(page, item);
        await expect(nextBtn).toBeEnabled();
        await nextBtn.click();
      }

      // Gate 4: Treasure Crate (5 mixed review — answer all 5 right -> opens crate!)
      for (let s = 0; s < 5; s += 1) {
        await expect(heading).toBeVisible();
        const item = await findCurrentActivity(page, island.items);
        await answerCurrentActivity(page, item);
        await expect(nextBtn).toBeEnabled();
        await nextBtn.click();
      }

      // Crate ready -> open it and verify reward pills appear
      const openCrateBtn = page.getByRole('button', { name: /Open Treasure Crate/i });
      await expect(openCrateBtn).toBeVisible({ timeout: 5_000 });
      await openCrateBtn.click();
      await expect(page.locator('.crate-loot-grid')).toBeVisible();
      await expect(page.getByText(/Treasure Unlocked!/i)).toBeVisible();
    });
  }
});
