import { expect, test } from '@playwright/test';
import { NUMBER_DOCK_TIER_POOLS } from '../src/learning/numberDockQuest';

const ALL_ND = [
  ...NUMBER_DOCK_TIER_POOLS.gentle,
  ...NUMBER_DOCK_TIER_POOLS.standard,
  ...NUMBER_DOCK_TIER_POOLS.challenge,
];

function findNdByPrompt(prompt: string) {
  const clean = prompt.trim();
  return ALL_ND.find(q => q.prompt.trim() === clean || q.promptSw.trim() === clean);
}

async function walkToTrailGate(page: import('@playwright/test').Page, actionBtn: import('@playwright/test').Locator) {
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

test('saves Trail Gate IDs on start so reload shows the same question, and clears them on completion so replay serves different questions', async ({ page }) => {
  await page.goto('/');

  await page.locator('#explorer-name-input').fill('Zuri');
  await page.locator('#parent-consent-checkbox').check();
  await page.getByRole('button', { name: /Save & Start Exploring/i }).click();

  await page.getByRole('button', { name: /Start Your/i }).click();
  await page.getByText('Mathematics', { exact: true }).first().click();

  const actionBtn = page.locator('.ctrl-action-btn').first();
  await expect(actionBtn).toBeVisible();
  await actionBtn.click();
  await expect(page.locator('.ctrl-action-btn', { hasText: /Sail Map/i })).toBeVisible({ timeout: 10_000 });

  await walkToTrailGate(page, actionBtn);
  await actionBtn.click();

  const heading = page.locator('.lesson-clean-card h3');
  await expect(heading).toBeVisible();
  const initialQ1 = ((await heading.textContent()) ?? '').trim();

  // Reload BEFORE pressing Next — lockedCheckpointIds saved on start must restore the exact same Q1
  await page.waitForTimeout(300);
  await page.reload();
  await page.getByRole('button', { name: /Start Your/i }).click();
  await page.getByText('Mathematics', { exact: true }).first().click();
  await actionBtn.click();
  await expect(page.locator('.ctrl-action-btn', { hasText: /Sail Map/i })).toBeVisible({ timeout: 10_000 });
  await walkToTrailGate(page, actionBtn);
  await actionBtn.click();

  await expect(heading).toHaveText(initialQ1);

  // Finish Trail Gate (3 questions)
  const firstRunPrompts: string[] = [];
  for (let step = 0; step < 3; step += 1) {
    const prompt = ((await heading.textContent()) ?? '').trim();
    firstRunPrompts.push(prompt);
    const item = findNdByPrompt(prompt);
    expect(item, `Prompt should exist in Number Dock pool: ${prompt}`).toBeDefined();
    const optionButtons = page.locator('.lesson-clean-answers .answer-option');
    const count = await optionButtons.count();
    let clicked = false;
    for (let i = 0; i < count; i += 1) {
      const txt = ((await optionButtons.nth(i).locator('.answer-text').textContent()) ?? '').trim();
      const origIdx = item!.options!.findIndex(o => o.trim() === txt);
      if (origIdx === item!.correctAnswer) {
        await optionButtons.nth(i).click();
        clicked = true;
        break;
      }
    }
    expect(clicked).toBe(true);
    await page.getByRole('button', { name: /Next/i }).first().click();
  }

  // Click Trail Gate pill in the quest bar to replay it -> should clear/serve different questions
  await page.locator('.quest-trail button').first().click();
  await expect(heading).toBeVisible();
  await expect
    .poll(async () => ((await heading.textContent()) ?? '').trim(), { timeout: 5_000 })
    .not.toBe(firstRunPrompts[2]);
  const replayQ1 = ((await heading.textContent()) ?? '').trim();
  expect(firstRunPrompts).not.toContain(replayQ1);
});
