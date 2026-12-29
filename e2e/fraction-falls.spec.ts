import { expect, test } from '@playwright/test';
import { FRACTION_FALLS_TIER_POOLS } from '../src/learning/fractionFallsQuest';

const ALL_FF_ITEMS = [
  ...FRACTION_FALLS_TIER_POOLS.gentle,
  ...FRACTION_FALLS_TIER_POOLS.standard,
  ...FRACTION_FALLS_TIER_POOLS.challenge,
];

function findItemByPrompt(promptText: string) {
  const clean = promptText.trim();
  const match = ALL_FF_ITEMS.find(
    item => item.prompt.trim() === clean || item.promptSw.trim() === clean
  );
  if (!match) {
    throw new Error(`Prompt not found in FRACTION_FALLS_TIER_POOLS: "${clean}"`);
  }
  return match;
}

async function walkOffDockUntilInteract(
  page: import('@playwright/test').Page,
  actionBtn: import('@playwright/test').Locator
) {
  await page.keyboard.down('ArrowRight');
  try {
    await expect
      .poll(async () => ((await actionBtn.textContent()) ?? '').trim(), {
        timeout: 8_000,
        intervals: [100, 150, 200],
      })
      .toMatch(/Interact|Gusa|Start Challenges|Anza Changamoto/i);
  } finally {
    await page.keyboard.up('ArrowRight');
  }
}

async function unlockFractionFallsXp(page: import('@playwright/test').Page) {
  await page.evaluate(async () => {
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.open('LearnQuestLocal');
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction('progress', 'readwrite');
        tx.objectStore('progress').put({
          eventId: 'e2e-unlock-ff-xp',
          subjectId: 'maths',
          islandId: 'number-dock',
          lessonId: 'number-dock',
          xpEarned: 60,
          score: 100,
          completedAt: new Date().toISOString(),
          synced: false,
        });
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => { db.close(); reject(tx.error); };
      };
      req.onerror = () => reject(req.error);
    });
  });
}

test('Fraction Falls shows specific misconception hints after 1st and 2nd wrong answers in EN and SW, hides New Set, and shows Light 3 lanterns / Taa 3', async ({ page }) => {
  await page.goto('/');

  // Register learner in English
  await page.locator('#explorer-name-input').fill('Baraka');
  await page.locator('#parent-consent-checkbox').check();
  await page.getByRole('button', { name: /Save & Start Exploring/i }).click();

  // Grant 60 XP so Fraction Falls is unlocked directly
  await unlockFractionFallsXp(page);
  await page.reload();

  // Enter Mathematics map
  await page.getByRole('button', { name: /Start Your/i }).click();
  await page.getByText('Mathematics', { exact: true }).first().click();

  // Fly to Fraction Falls using Next Island button, then Alight
  const nextIslandBtn = page.locator('.ctrl-action-btn', { hasText: /Next Island/i });
  await expect(nextIslandBtn).toBeVisible();
  await nextIslandBtn.click();

  const actionBtn = page.locator('.ctrl-action-btn').first();
  await expect
    .poll(async () => ((await actionBtn.textContent()) ?? '').trim(), { timeout: 12_000 })
    .toMatch(/Fraction Falls/i);
  await actionBtn.click();
  await expect(page.locator('.ctrl-action-btn', { hasText: /Sail Map/i })).toBeVisible({ timeout: 10_000 });

  // Open the island modal and explicitly ensure Trail Gate is selected and active
  await walkOffDockUntilInteract(page, actionBtn);
  await actionBtn.click();
  const trailGateNodeEn = page.locator('.quest-trail .quest-node').first();
  await trailGateNodeEn.click();
  await expect(trailGateNodeEn).toHaveClass(/is-active/);
  await expect(trailGateNodeEn).toContainText(/Trail Gate/i);

  // Check quest length label ("Light 3 lanterns") and New Set is hidden
  await expect(page.locator('.quest-trail')).toContainText(/Light 3 lanterns/i);
  await expect(page.locator('.lesson-chip-btn', { hasText: /New Set/i })).toHaveCount(0);

  // Read Q1 and find both wrong options + their specific misconception hints (EN)
  const heading = page.locator('.lesson-clean-card h3');
  const q1Prompt = ((await heading.textContent()) ?? '').trim();
  const q1Item = findItemByPrompt(q1Prompt);
  const optionButtons = page.locator('.lesson-clean-answers .answer-option');
  const count = await optionButtons.count();

  const wrongs: Array<{ btnIdx: number; hintEn: string; hintSw: string }> = [];
  for (let i = 0; i < count; i += 1) {
    const text = ((await optionButtons.nth(i).locator('.answer-text').textContent()) ?? '').trim();
    const origIdx = q1Item.options!.findIndex(o => o.trim() === text);
    if (origIdx !== q1Item.correctAnswer) {
      const fb = q1Item.wrongOptionFeedback![origIdx];
      wrongs.push({ btnIdx: i, hintEn: fb.explanation, hintSw: fb.explanationSw });
    }
  }
  expect(wrongs.length).toBe(2);

  // 1st wrong answer -> specific EN misconception hint MUST be shown (not generic hint)
  await optionButtons.nth(wrongs[0].btnIdx).click();
  const hintBox = page.locator('.lesson-clean-hint p');
  await expect(hintBox).toHaveText(wrongs[0].hintEn);

  // 2nd wrong answer -> specific EN misconception hint for option 2 MUST be shown
  await optionButtons.nth(wrongs[1].btnIdx).click();
  await expect(hintBox).toHaveText(wrongs[1].hintEn);

  // Close, switch language to Kiswahili via Settings, and re-verify SW misconception hint + translated UI
  await page.locator('button[aria-label="Close"]').click();
  await page.locator('.settings-gear-btn').last().click();
  await page.getByRole('button', { name: /Kiswahili/i }).click();

  // Wait for Phaser scene refresh after language change, walk off dock so action button is Interact, and reopen Trail Gate
  await expect(page.locator('.ctrl-action-btn', { hasText: /Ramani/i })).toBeVisible({ timeout: 10_000 });
  await walkOffDockUntilInteract(page, actionBtn);
  await actionBtn.click();
  const trailGateNodeSw = page.locator('.quest-trail .quest-node').first();
  await trailGateNodeSw.click();
  await expect(trailGateNodeSw).toHaveClass(/is-active/);
  await expect(trailGateNodeSw).toContainText(/Lango la Njia/i);
  await expect(page.locator('.quest-trail')).toContainText(/Taa 3/i);
  await expect(page.locator('.mode-switch-pills')).toContainText(/Soma/i);
  await expect(page.locator('.mode-switch-pills')).toContainText(/Mazoezi/i);
  await expect(page.locator('.mode-switch-pills')).toContainText(/Marudio/i);
  await expect(page.locator('.lesson-chip-btn', { hasText: /Sikiliza/i })).toBeVisible();

  const swPrompt = ((await heading.textContent()) ?? '').trim();
  const swItem = findItemByPrompt(swPrompt);
  const swWrongs: Array<{ btnIdx: number; hintSw: string }> = [];
  for (let i = 0; i < (await optionButtons.count()); i += 1) {
    const text = ((await optionButtons.nth(i).locator('.answer-text').textContent()) ?? '').trim();
    const origIdx = swItem.optionsSw!.findIndex(o => o.trim() === text);
    if (origIdx !== swItem.correctAnswer) {
      swWrongs.push({ btnIdx: i, hintSw: swItem.wrongOptionFeedback![origIdx].explanationSw });
    }
  }
  await optionButtons.nth(swWrongs[0].btnIdx).click();
  await expect(hintBox).toHaveText(swWrongs[0].hintSw);
  await optionButtons.nth(swWrongs[1].btnIdx).click();
  await expect(hintBox).toHaveText(swWrongs[1].hintSw);
});
