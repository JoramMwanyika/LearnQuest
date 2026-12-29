import { loadLatestDailyMathsBatch } from '../offline/db';
import type { QuestActivityItem } from '../learning/discoveryHarbourQuest';
import type { DailyMathsQuestionCandidate } from '../../amplify/functions/daily-maths-generator/validator';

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
 * Daily Bedrock generation / S3 storage is switched off and not ported to Amplify Gen 3.
 * Returns any previously cached validated daily maths batch from Dexie offline storage.
 */
export async function fetchAndCacheDailyMathsBatch(
  islandId: string
): Promise<QuestActivityItem[]> {
  try {
    const cached = await loadLatestDailyMathsBatch(islandId);
    if (!cached?.questionsJson) return [];
    const parsed = JSON.parse(cached.questionsJson) as DailyMathsQuestionCandidate[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(q => q.islandId === islandId)
      .map(candidateToActivity);
  } catch {
    return [];
  }
}
