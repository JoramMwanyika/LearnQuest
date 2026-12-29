import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('docs/screenshots');
fs.mkdirSync(OUT_DIR, { recursive: true });

const preview = spawn('npx', ['vite', 'preview', '--port', '4179', '--strictPort', '--host', '127.0.0.1'], {
  shell: true,
  stdio: 'ignore',
});

async function waitForServer(url, timeoutMs = 15_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {}
    await new Promise(r => setTimeout(r, 300));
  }
  throw new Error('Preview server did not start');
}

const URL = 'http://127.0.0.1:4179';

try {
  await waitForServer(URL);
  const browser = await chromium.launch({ channel: 'chrome', headless: true });

  // 1. Desktop screenshots (1366x768)
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await ctx.newPage();
  await page.goto(URL);

  // Register learner
  await page.locator('#explorer-name-input').fill('Amani');
  await page.locator('#parent-consent-checkbox').check();
  await page.getByRole('button', { name: /Save & Start Exploring/i }).click();

  // Seed 60 XP so Fraction Falls is unlocked
  await page.evaluate(async () => {
    await new Promise((resolve, reject) => {
      const req = indexedDB.open('LearnQuestLocal');
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction('progress', 'readwrite');
        tx.objectStore('progress').put({
          eventId: 'shot-unlock-xp',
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
  await page.reload();

  // Enter Maths World Map
  await page.getByRole('button', { name: /Start Your/i }).click();
  await page.getByText('Mathematics', { exact: true }).first().click();
  await page.locator('.ctrl-action-btn').first().waitFor({ state: 'visible', timeout: 10_000 });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(OUT_DIR, 'world-map.png') });
  console.log('SAVED: world-map.png');

  // Enter Number Dock island
  await page.locator('.ctrl-action-btn').first().click();
  await page.locator('.ctrl-action-btn', { hasText: /Sail Map/i }).waitFor({ state: 'visible', timeout: 10_000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(OUT_DIR, 'number-dock-island.png') });
  console.log('SAVED: number-dock-island.png');

  // Walk to Trail Gate and open Q1 (demonstrating adaptive drop on 2 wrong answers!)
  await page.keyboard.down('ArrowRight');
  const start = Date.now();
  while (Date.now() - start < 8000) {
    const txt = ((await page.locator('.ctrl-action-btn').first().textContent()) ?? '').trim();
    if (/Interact|Start Challenges/i.test(txt)) break;
    await page.waitForTimeout(150);
  }
  await page.keyboard.up('ArrowRight');
  await page.locator('.ctrl-action-btn').first().click();
  await page.locator('.lesson-clean-card h3').waitFor({ state: 'visible', timeout: 8000 });

  // Screenshot BEFORE wrong answers (Standard Tier + 0/3 -> Challenge pill)
  await page.screenshot({ path: path.join(OUT_DIR, 'adaptive-before-standard.png') });
  console.log('SAVED: adaptive-before-standard.png');

  // Trigger 2 wrong clicks until badge flips to Guided Tier
  const opts = page.locator('.lesson-clean-answers .answer-option');
  for (let i = 0; i < (await opts.count()); i += 1) {
    const badgeTxt = (await page.locator('.adaptive-badge').textContent()) ?? '';
    if (/Guided/i.test(badgeTxt)) break;
    if (!(await opts.nth(i).isDisabled())) {
      await opts.nth(i).click();
      await page.waitForTimeout(250);
    }
  }
  // If first option happened to be correct, just move on; capture the real state shown
  await page.screenshot({ path: path.join(OUT_DIR, 'adaptive-after-guided.png') });
  console.log('SAVED: adaptive-after-guided.png', 'badge:', ((await page.locator('.adaptive-badge').textContent()) ?? '').trim());

  await ctx.close();

  // 2. Phone viewport screenshot (390x844) showing clean responsive modal + streak pill
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mpage = await mctx.newPage();
  await mpage.goto(URL);
  await mpage.getByRole('button', { name: /Continue in portrait/i }).click();
  await mpage.locator('#explorer-name-input').fill('Zuri');
  await mpage.locator('#parent-consent-checkbox').check();
  await mpage.getByRole('button', { name: /Save & Start Exploring/i }).click();
  await mpage.getByRole('button', { name: /Start Your/i }).click();
  await mpage.getByText('Mathematics', { exact: true }).first().click();
  const mapPortraitBtn = mpage.getByRole('button', { name: /Continue in portrait/i });
  if (await mapPortraitBtn.isVisible().catch(() => false)) {
    await mapPortraitBtn.click();
  }
  await mpage.locator('.ctrl-action-btn').first().waitFor({ state: 'visible', timeout: 10_000 });
  await mpage.locator('.ctrl-action-btn').first().click();
  await mpage.locator('.ctrl-action-btn', { hasText: /Sail Map/i }).waitFor({ state: 'visible', timeout: 10_000 });
  await mpage.keyboard.down('ArrowRight');
  const mstart = Date.now();
  while (Date.now() - mstart < 8000) {
    const txt = ((await mpage.locator('.ctrl-action-btn').first().textContent()) ?? '').trim();
    if (/Interact|Start Challenges/i.test(txt)) break;
    await mpage.waitForTimeout(150);
  }
  await mpage.keyboard.up('ArrowRight');
  await mpage.locator('.ctrl-action-btn').first().click();
  await mpage.locator('.lesson-clean-card h3').waitFor({ state: 'visible', timeout: 8000 });
  await mpage.screenshot({ path: path.join(OUT_DIR, 'phone-question-streak.png') });
  console.log('SAVED: phone-question-streak.png');
  await mctx.close();

  await browser.close();
} finally {
  preview.kill();
}
