import { expect, type Page } from '@playwright/test';
import type { QuestActivityItem } from '../src/learning/discoveryHarbourQuest';
import { NUMBER_DOCK_TIER_POOLS } from '../src/learning/numberDockQuest';
import { FRACTION_FALLS_TIER_POOLS } from '../src/learning/fractionFallsQuest';
import {
  SHAPE_SHORE_TIER_POOLS,
  DATA_DUNES_TIER_POOLS,
  RATIO_REEF_TIER_POOLS,
  ALGEBRA_ATOLL_TIER_POOLS,
} from '../src/learning/mathsGateQuests';

export interface IslandPoolConfig {
  id: string;
  name: string;
  xpRequired: number;
  items: QuestActivityItem[];
}

export const MATHS_ISLAND_CONFIGS: IslandPoolConfig[] = [
  {
    id: 'number-dock',
    name: 'Number Dock',
    xpRequired: 0,
    items: [
      ...NUMBER_DOCK_TIER_POOLS.gentle,
      ...NUMBER_DOCK_TIER_POOLS.standard,
      ...NUMBER_DOCK_TIER_POOLS.challenge,
    ],
  },
  {
    id: 'fraction-falls',
    name: 'Fraction Falls',
    xpRequired: 40,
    items: [
      ...FRACTION_FALLS_TIER_POOLS.gentle,
      ...FRACTION_FALLS_TIER_POOLS.standard,
      ...FRACTION_FALLS_TIER_POOLS.challenge,
    ],
  },
  {
    id: 'shape-shore',
    name: 'Shape Shore',
    xpRequired: 100,
    items: [
      ...SHAPE_SHORE_TIER_POOLS.gentle,
      ...SHAPE_SHORE_TIER_POOLS.standard,
      ...SHAPE_SHORE_TIER_POOLS.challenge,
    ],
  },
  {
    id: 'data-dunes',
    name: 'Data Dunes',
    xpRequired: 180,
    items: [
      ...DATA_DUNES_TIER_POOLS.gentle,
      ...DATA_DUNES_TIER_POOLS.standard,
      ...DATA_DUNES_TIER_POOLS.challenge,
    ],
  },
  {
    id: 'ratio-reef',
    name: 'Ratio Reef',
    xpRequired: 260,
    items: [
      ...RATIO_REEF_TIER_POOLS.gentle,
      ...RATIO_REEF_TIER_POOLS.standard,
      ...RATIO_REEF_TIER_POOLS.challenge,
    ],
  },
  {
    id: 'algebra-atoll',
    name: 'Algebra Atoll',
    xpRequired: 340,
    items: [
      ...ALGEBRA_ATOLL_TIER_POOLS.gentle,
      ...ALGEBRA_ATOLL_TIER_POOLS.standard,
      ...ALGEBRA_ATOLL_TIER_POOLS.challenge,
    ],
  },
];

export function findItemByPrompt(items: QuestActivityItem[], promptText: string): QuestActivityItem {
  const clean = promptText.trim();
  const match = items.find(
    item => item.prompt.trim() === clean || item.promptSw.trim() === clean
  );
  if (!match) {
    throw new Error(`Prompt not found in pool: "${clean}"`);
  }
  return match;
}

export async function findCurrentActivity(
  page: Page,
  items: QuestActivityItem[]
): Promise<QuestActivityItem> {
  const heading = page.locator('.lesson-clean-card h3');
  const clean = ((await heading.textContent()) ?? '').trim();
  const candidates = items.filter(
    item => item.prompt.trim() === clean || item.promptSw.trim() === clean
  );
  if (candidates.length === 0) {
    throw new Error(`Prompt not found in pool: "${clean}"`);
  }
  if (candidates.length === 1) return candidates[0];

  // Disambiguate when two items share the same prompt (e.g. match or order or mcq)
  const leftTileCount = await page.locator('.match-col').first().locator('.match-tile').count();
  if (leftTileCount > 0) {
    const lefts = await page.locator('.match-col').first().locator('.match-tile').allTextContents();
    const cleanLefts = lefts.map(t => t.trim());
    const found = candidates.find(
      c =>
        c.kind === 'match' &&
        (c.matchPairs ?? []).length === cleanLefts.length &&
        (c.matchPairs ?? []).every((p, i) => p.left.trim() === cleanLefts[i] || p.leftSw.trim() === cleanLefts[i])
    );
    if (found) return found;
  }

  const orderCount = await page.locator('.puzzle-step-list .puzzle-step-btn').count();
  if (orderCount > 0) {
    const stepTexts: string[] = [];
    for (let i = 0; i < orderCount; i += 1) {
      stepTexts.push(
        ((await page.locator('.puzzle-step-list .puzzle-step-btn').nth(i).locator('span').nth(1).textContent()) ?? '').trim()
      );
    }
    const found = candidates.find(
      c =>
        c.kind === 'order' &&
        (c.orderSteps ?? []).length === stepTexts.length &&
        (c.orderSteps ?? []).every(s => stepTexts.includes(s.trim()))
    );
    if (found) return found;
  }

  const optCount = await page.locator('.lesson-clean-answers .answer-option').count();
  if (optCount > 0) {
    const optTexts = (
      await page.locator('.lesson-clean-answers .answer-option .answer-text').allTextContents()
    ).map(t => t.trim());
    const found = candidates.find(
      c =>
        c.kind === 'mcq' &&
        (c.options ?? []).every(o => optTexts.includes(o.trim()))
    );
    if (found) return found;
  }

  return candidates[0];
}

export async function registerLearner(
  page: Page,
  name = 'Baraka',
  opts: { dismissPortraitPrompt?: boolean } = {}
) {
  if (opts.dismissPortraitPrompt) {
    const portraitBtn = page.getByRole('button', { name: /Continue in portrait|Endelea wima/i });
    await expect(portraitBtn).toBeVisible({ timeout: 5_000 });
    await portraitBtn.click();
  }
  const nameInput = page.locator('#explorer-name-input');
  await expect(nameInput).toBeVisible();
  await nameInput.fill(name);
  await page.locator('#parent-consent-checkbox').check();
  await page.getByRole('button', { name: /Save & Start Exploring/i }).click();
}

export async function seedXp(page: Page, xpEarned: number) {
  await page.evaluate(async xp => {
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.open('LearnQuestLocal');
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction('progress', 'readwrite');
        tx.objectStore('progress').put({
          eventId: `e2e-unlock-xp-${xp}`,
          subjectId: 'maths',
          islandId: 'number-dock',
          lessonId: 'number-dock',
          xpEarned: xp,
          score: 100,
          completedAt: new Date().toISOString(),
          synced: false,
        });
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error);
        };
      };
      req.onerror = () => reject(req.error);
    });
  }, xpEarned);
}

export async function openMathsMap(page: Page) {
  await page.getByRole('button', { name: /Start Your|Anza/i }).click();
  await page.getByText(/Mathematics|Hisabati/i).first().click();
}

export async function flyToAndEnterIsland(page: Page, islandName: string) {
  const actionBtn = page.locator('.ctrl-action-btn').first();
  await expect(actionBtn).toBeVisible({ timeout: 10_000 });
  const nextBtn = page.locator('.ctrl-action-btn', { hasText: /Next Island|Kisiwa Kijacho/i });

  for (let hops = 0; hops < 8; hops += 1) {
    const label = ((await actionBtn.textContent()) ?? '').trim();
    if (label.toLowerCase().includes(islandName.toLowerCase())) break;
    await nextBtn.click();
    await expect
      .poll(async () => ((await actionBtn.textContent()) ?? '').trim(), { timeout: 10_000 })
      .not.toBe(label);
  }

  await expect
    .poll(async () => ((await actionBtn.textContent()) ?? '').trim(), { timeout: 12_000 })
    .toMatch(new RegExp(islandName, 'i'));
  await actionBtn.click();
  await expect(page.locator('.ctrl-action-btn', { hasText: /Sail Map|Ramani/i })).toBeVisible({
    timeout: 10_000,
  });
}

export async function walkOffDockUntilInteract(page: Page) {
  const actionBtn = page.locator('.ctrl-action-btn').first();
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
  await actionBtn.click();
}

export async function answerCurrentActivity(
  page: Page,
  item: QuestActivityItem,
  opts: { wrongFirst?: boolean; wrongOnly?: boolean } = {}
) {
  const { wrongFirst = false, wrongOnly = false } = opts;

  if (item.kind === 'mcq') {
    const optionButtons = page.locator('.lesson-clean-answers .answer-option');
    const count = await optionButtons.count();
    const correctText = item.options![item.correctAnswer!].trim();
    let correctIdx = -1;
    let wrongIdx = -1;
    for (let i = 0; i < count; i += 1) {
      const txt = ((await optionButtons.nth(i).locator('.answer-text').textContent()) ?? '').trim();
      if (txt === correctText) correctIdx = i;
      else if (wrongIdx === -1) wrongIdx = i;
    }
    expect(correctIdx, `Correct option "${correctText}" not found`).toBeGreaterThanOrEqual(0);
    if ((wrongFirst || wrongOnly) && wrongIdx >= 0) {
      await optionButtons.nth(wrongIdx).click();
      await expect(page.locator('.lesson-clean-hint')).toBeVisible();
      if (wrongOnly) return;
    }
    await optionButtons.nth(correctIdx).click();
    return;
  }

  if (item.kind === 'order') {
    const stepBtns = page.locator('.puzzle-step-list .puzzle-step-btn');
    const count = await stepBtns.count();
    const orderedSteps = item.orderSteps ?? [];
    if (wrongFirst) {
      // Pick in reverse order first to trigger mistake feedback
      for (let i = orderedSteps.length - 1; i >= 0; i -= 1) {
        await stepBtns.filter({ hasText: orderedSteps[i] }).first().click();
      }
      await expect(page.locator('.puzzle-feedback.is-wrong')).toBeVisible();
      await page.locator('.puzzle-reset-btn').click();
    }
    for (let i = 0; i < orderedSteps.length; i += 1) {
      let clicked = false;
      for (let j = 0; j < count; j += 1) {
        const txt = ((await stepBtns.nth(j).locator('span').nth(1).textContent()) ?? '').trim();
        if (txt === orderedSteps[i].trim()) {
          await stepBtns.nth(j).click();
          clicked = true;
          break;
        }
      }
      expect(clicked, `Order step not found: "${orderedSteps[i]}"`).toBe(true);
    }
    return;
  }

  if (item.kind === 'match') {
    const pairs = item.matchPairs ?? [];
    const leftBtns = page.locator('.match-col').first().locator('.match-tile');
    const rightBtns = page.locator('.match-col').last().locator('.match-tile');

    if (wrongFirst && pairs.length >= 2) {
      // Match left[0] with right text of pair[1] to trigger mistake
      await leftBtns.nth(0).click();
      const wrongRightTxt = pairs[1].right.trim();
      for (let r = 0; r < (await rightBtns.count()); r += 1) {
        const txt = ((await rightBtns.nth(r).textContent()) ?? '').trim();
        if (txt === wrongRightTxt) {
          await rightBtns.nth(r).click();
          break;
        }
      }
      await expect(page.locator('.lesson-clean-hint')).toBeVisible();
    }

    for (let i = 0; i < pairs.length; i += 1) {
      await leftBtns.nth(i).click();
      const targetRight = pairs[i].right.trim();
      let matched = false;
      for (let r = 0; r < (await rightBtns.count()); r += 1) {
        const txt = ((await rightBtns.nth(r).textContent()) ?? '').trim();
        if (txt === targetRight) {
          await rightBtns.nth(r).click();
          matched = true;
          break;
        }
      }
      expect(matched, `Match right pair not found: "${targetRight}"`).toBe(true);
    }
    return;
  }

  if (item.kind === 'short-problem') {
    const input = page.locator('.short-problem-row input');
    const checkBtn = page.locator('.short-problem-row button');
    if (wrongFirst || wrongOnly) {
      await input.fill('999999');
      await checkBtn.click();
      await expect(page.locator('.lesson-clean-hint')).toBeVisible();
      if (wrongOnly) return;
    }
    const answer = (item.acceptedAnswers ?? [''])[0];
    await input.fill(answer);
    await checkBtn.click();
    return;
  }

  throw new Error(`Unsupported item kind: ${(item as { kind: string }).kind}`);
}
