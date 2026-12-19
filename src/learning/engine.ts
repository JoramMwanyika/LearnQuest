import { expandedIslandSets } from '../curriculum';
import type {
  CurriculumQuestion,
  DifficultyTier,
  Language,
  LearningMode,
  StudentMasteryRecord,
  SubjectId,
} from '../types';
import { getQuestionForDifficulty, getQuestionsForIsland } from './questionBank';

export interface LearningRecommendation {
  islandId: string;
  subjectId: SubjectId;
  reason: string;
  recommendedDifficulty: DifficultyTier;
  mode: LearningMode;
}

export function getNextRecommendedDifficulty(mastery?: StudentMasteryRecord): DifficultyTier {
  if (!mastery || mastery.attempted === 0) return 1;
  if (mastery.masteryScore >= 80) return 4;
  if (mastery.masteryScore >= 55) return 3;
  if (mastery.masteryScore >= 30) return 2;
  return 1;
}

export function getQuestionExplanation(q: CurriculumQuestion, language: Language): string {
  if (language === 'sw' && q.explanationSw) return q.explanationSw;
  return q.explanation;
}

export function getQuestionHint(q: CurriculumQuestion, language: Language): string {
  if (language === 'sw' && q.hintSw) return q.hintSw;
  return q.hint;
}

export function recommendNextLearningAction(
  subjectId: SubjectId,
  masteryRecords: StudentMasteryRecord[],
  playerXp: number
): LearningRecommendation | null {
  const islands = expandedIslandSets[subjectId];
  const byIsland = new Map(masteryRecords.filter(r => r.subjectId === subjectId).map(r => [r.islandId, r]));

  const needsRevision = islands.find(isl => {
    const rec = byIsland.get(isl.id);
    return rec && rec.status === 'needs-revision';
  });
  if (needsRevision) {
    return {
      islandId: needsRevision.id,
      subjectId,
      reason: `Revise “${needsRevision.lessonTitle}” to strengthen your understanding before the next boss battle.`,
      recommendedDifficulty: 2,
      mode: 'revision',
    };
  }

  const nextUnlocked = islands.find(isl => {
    const unlocked = isl.requiredXp <= playerXp || isl.requiredXp === 0;
    const rec = byIsland.get(isl.id);
    return unlocked && (!rec || !rec.bossDefeated);
  });
  if (nextUnlocked) {
    const rec = byIsland.get(nextUnlocked.id);
    return {
      islandId: nextUnlocked.id,
      subjectId,
      reason: `Explore ${nextUnlocked.name} and defeat its Dungeon Master to master ${nextUnlocked.subtitle}.`,
      recommendedDifficulty: getNextRecommendedDifficulty(rec),
      mode: 'combat',
    };
  }

  return null;
}

export { getQuestionsForIsland, getQuestionForDifficulty };
export {
  generateAIQuestionsForIsland,
  generateOfflineRandomQuestions,
  shuffleQuestionBatch,
  shuffleQuestionOptions,
} from '../ai/questionGenerator';
