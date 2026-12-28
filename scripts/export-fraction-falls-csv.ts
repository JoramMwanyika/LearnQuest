import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Run with: npx tsx scripts/export-fraction-falls-csv.ts (or via node --experimental-strip-types / vitest)
import { FRACTION_FALLS_TIER_POOLS } from '../src/learning/fractionFallsQuest.ts';

function csvCell(val: unknown): string {
  const s = String(val ?? '');
  return `"${s.replaceAll('"', '""')}"`;
}

const headers = [
  'id',
  'tier',
  'checkpoint',
  'objectiveId',
  'difficulty',
  'topic_en',
  'topic_sw',
  'prompt_en',
  'prompt_sw',
  'options_en',
  'options_sw',
  'correct_letter',
  'correct_en',
  'hint_en',
  'hint_sw',
  'explanation_en',
  'explanation_sw',
  'wrong_option_misconceptions',
  'review_status',
  'teacher_approve',
  'teacher_change',
  'teacher_comment',
];

const rows: string[] = [headers.map(csvCell).join(',')];

for (const tier of ['gentle', 'standard', 'challenge'] as const) {
  for (const item of FRACTION_FALLS_TIER_POOLS[tier]) {
    const optsEn = item.options ?? [];
    const optsSw = item.optionsSw ?? [];
    const correctIdx = item.correctAnswer ?? 0;
    const correctLetter = String.fromCharCode(65 + correctIdx);
    const miscon = Object.entries(item.wrongOptionFeedback ?? {})
      .map(([idx, fb]) => {
        const letter = String.fromCharCode(65 + Number(idx));
        return `${letter}: ${fb.misconceptionId} | EN: ${fb.explanation} | SW: ${fb.explanationSw}`;
      })
      .join(' || ');

    rows.push(
      [
        item.id,
        tier,
        item.checkpointId,
        item.objectiveId,
        item.difficulty ?? '',
        item.topic,
        item.topicSw,
        item.prompt,
        item.promptSw,
        optsEn.map((o, i) => `${String.fromCharCode(65 + i)}) ${o}`).join(' | '),
        optsSw.map((o, i) => `${String.fromCharCode(65 + i)}) ${o}`).join(' | '),
        correctLetter,
        optsEn[correctIdx] ?? '',
        item.hint,
        item.hintSw,
        item.explanation,
        item.explanationSw,
        miscon,
        item.reviewStatus,
        '', // teacher_approve (Yes/No)
        '', // teacher_change
        '', // teacher_comment
      ]
        .map(csvCell)
        .join(',')
    );
  }
}

const here = dirname(fileURLToPath(import.meta.url));
const outPath = resolve(here, '..', 'docs', 'review', 'fraction-falls-kicd-review.csv');
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, rows.join('\n') + '\n', 'utf8');
console.log(`Exported ${rows.length - 1} Fraction Falls questions to ${outPath}`);
