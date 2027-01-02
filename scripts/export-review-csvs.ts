import fs from 'node:fs';
import path from 'node:path';
import type { QuestActivityItem } from '../src/learning/discoveryHarbourQuest';
import type { AdaptiveTier } from '../src/learning/adaptive';
import { NUMBER_DOCK_TIER_POOLS } from '../src/learning/numberDockQuest';
import {
  SHAPE_SHORE_TIER_POOLS,
  DATA_DUNES_TIER_POOLS,
  RATIO_REEF_TIER_POOLS,
  ALGEBRA_ATOLL_TIER_POOLS,
} from '../src/learning/mathsGateQuests';

const OUT_DIR = path.resolve('docs/review');
fs.mkdirSync(OUT_DIR, { recursive: true });

const HEADERS = [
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

function csvCell(value: unknown): string {
  const s = String(value ?? '').replace(/\r?\n/g, ' ');
  return `"${s.replace(/"/g, '""')}"`;
}

function formatOptions(arr: string[] | undefined): string {
  if (!arr || arr.length === 0) return '';
  return arr.map((o, i) => `${String.fromCharCode(65 + i)}) ${o}`).join(' | ');
}

function formatMisconceptions(item: QuestActivityItem): string {
  if (!item.wrongOptionFeedback) return '';
  return Object.entries(item.wrongOptionFeedback)
    .map(([idxStr, fb]) => {
      const letter = String.fromCharCode(65 + Number(idxStr));
      return `${letter}: ${fb.misconceptionId} | EN: ${fb.explanation} | SW: ${fb.explanationSw}`;
    })
    .join(' || ');
}

function exportPool(fileName: string, pools: Record<AdaptiveTier, QuestActivityItem[]>) {
  const lines: string[] = [HEADERS.map(csvCell).join(',')];
  let count = 0;

  for (const tier of ['gentle', 'standard', 'challenge'] as const) {
    for (const item of pools[tier]) {
      const correctIdx = typeof item.correctAnswer === 'number' ? item.correctAnswer : -1;
      const correctLetter =
        item.kind === 'mcq' && correctIdx >= 0 ? String.fromCharCode(65 + correctIdx) : item.kind;
      const correctEn =
        item.kind === 'mcq' && item.options && correctIdx >= 0
          ? item.options[correctIdx]
          : item.kind === 'short-problem'
            ? (item.acceptedAnswers ?? []).join(' / ')
            : item.kind === 'order'
              ? (item.orderSteps ?? []).join(' -> ')
              : item.kind === 'match'
                ? (item.matchPairs ?? []).map(p => `${p.left}=${p.right}`).join('; ')
                : '';

      const row = [
        item.id,
        tier,
        item.checkpointId,
        item.objectiveId,
        item.difficulty,
        item.topic,
        item.topicSw ?? '',
        item.prompt,
        item.promptSw,
        formatOptions(item.options),
        formatOptions(item.optionsSw),
        correctLetter,
        correctEn,
        item.hint,
        item.hintSw,
        item.explanation,
        item.explanationSw,
        formatMisconceptions(item),
        item.reviewStatus ?? 'draft-kicd-review',
        '', // teacher_approve (blank for teacher to fill)
        '', // teacher_change (blank for teacher to fill)
        '', // teacher_comment (blank for teacher to fill)
      ];
      lines.push(row.map(csvCell).join(','));
      count += 1;
    }
  }

  const outPath = path.join(OUT_DIR, fileName);
  fs.writeFileSync(outPath, `${lines.join('\n')}\n`, 'utf8');
  console.log(`EXPORTED: ${fileName} (${count} items)`);
}

exportPool('number-dock-kicd-review.csv', NUMBER_DOCK_TIER_POOLS);
exportPool('shape-shore-kicd-review.csv', SHAPE_SHORE_TIER_POOLS);
exportPool('data-dunes-kicd-review.csv', DATA_DUNES_TIER_POOLS);
exportPool('ratio-reef-kicd-review.csv', RATIO_REEF_TIER_POOLS);
exportPool('algebra-atoll-kicd-review.csv', ALGEBRA_ATOLL_TIER_POOLS);
