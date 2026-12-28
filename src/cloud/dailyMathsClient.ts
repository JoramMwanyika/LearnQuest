import { downloadData } from 'aws-amplify/storage';
import {
  loadLatestDailyMathsBatch,
  saveDailyMathsBatch,
} from '../offline/db';
import type { QuestActivityItem } from '../learning/discoveryHarbourQuest';
import {
  validateDailyMathsBatch,
  type DailyMathsQuestionCandidate,
} from '../../amplify/functions/daily-maths-generator/validator';

interface StoredBatchPayload {
  batchDate?: string;
  islandId?: string;
  curriculumVersion?: string;
  questions?: DailyMathsQuestionCandidate[];
}

function candidateToActivity(c: DailyMathsQuestionCandidate): QuestActivityItem {
  return {
    id: c.id,
    checkpointId: 'trail-gate',
    kind: 'mcq',
    objectiveId: `obj-math-${c.subStrand.split(' ')[0].replace('.', '-')}`,
    topic: c.subStrand,
    topicSw: c.subStrand,
    prompt: c.prompt,
    promptSw: c.promptSw,
    hint: c.hint,
    hintSw: c.hintSw,
    explanation: c.explanation,
    explanationSw: c.explanationSw,
    options: c.options,
    optionsSw: c.optionsSw,
    correctAnswer: c.correctAnswer,
    reviewStatus: 'draft-kicd-review',
    difficulty: c.tier === 'gentle' ? 1 : c.tier === 'standard' ? 2 : 4,
    curriculumVersion: 'kicd-2021-draft',
    strand: c.strand,
    subStrand: c.subStrand,
    learningOutcome: c.learningOutcome,
    tier: c.tier,
  };
}

/**
 * Downloads the latest validated daily maths batch from S3 (when online),
 * caches it in Dexie v8, and returns usable QuestActivityItems.
 * Falls back cleanly to the cached Dexie batch when offline or on any error.
 */
export async function fetchAndCacheDailyMathsBatch(
  islandId: string
): Promise<QuestActivityItem[]> {
  if (typeof navigator !== 'undefined' && navigator.onLine) {
    try {
      const download = downloadData({ path: 'lesson-packages/maths/daily/latest.json' });
      const { body } = await download.result;
      const text = await body.text();
      const parsed = JSON.parse(text) as StoredBatchPayload;
      if (
        parsed.curriculumVersion === 'kicd-2021-draft' &&
        Array.isArray(parsed.questions)
      ) {
        const validated = validateDailyMathsBatch(parsed.questions);
        if (validated.published.length > 0) {
          const batchDate = parsed.batchDate ?? new Date().toISOString().slice(0, 10);
          await saveDailyMathsBatch({
            batchDate,
            curriculumVersion: 'kicd-2021-draft',
            islandId: parsed.islandId ?? islandId,
            questionsJson: JSON.stringify(validated.published),
            downloadedAt: new Date().toISOString(),
          });
          return validated.published
            .filter(q => q.islandId === islandId)
            .map(candidateToActivity);
        }
      }
    } catch {
      // Offline, unauthenticated, or bucket not yet populated — fall back to local cache
    }
  }

  try {
    const cached = await loadLatestDailyMathsBatch(islandId);
    if (!cached) return [];
    const parsed = JSON.parse(cached.questionsJson) as DailyMathsQuestionCandidate[];
    if (!Array.isArray(parsed)) return [];
    return parsed.map(candidateToActivity);
  } catch {
    return [];
  }
}
