import type {
  BattleQuestionAttempt,
  DifficultyTier,
  StudentMasteryRecord,
  SubjectId,
} from '../types';
import { getLearningObjectiveForIsland } from './questionBank';

export function computeMasteryScore(record: Pick<StudentMasteryRecord, 'attempted' | 'correct' | 'hintsUsed' | 'highestDifficulty' | 'bossDefeated'>): {
  score: number;
  status: StudentMasteryRecord['status'];
} {
  if (record.attempted === 0) {
    return { score: 0, status: 'needs-revision' };
  }
  const accuracy = record.correct / record.attempted; // 0..1
  const hintPenalty = Math.min(20, record.hintsUsed * 4);
  const diffBonus = (record.highestDifficulty - 1) * 8; // up to +24
  const bossBonus = record.bossDefeated ? 16 : 0;

  const raw = Math.round(accuracy * 65 + diffBonus + bossBonus - hintPenalty);
  const score = Math.max(5, Math.min(100, raw));

  const status: StudentMasteryRecord['status'] =
    score >= 80 && record.highestDifficulty >= 3 ? 'mastered' : score >= 50 ? 'developing' : 'needs-revision';

  return { score, status };
}

export function applyAttemptsToMastery(
  existing: StudentMasteryRecord | undefined,
  subjectId: SubjectId,
  islandId: string,
  attempts: BattleQuestionAttempt[],
  bossDefeated = false
): StudentMasteryRecord {
  const obj = getLearningObjectiveForIsland(subjectId, islandId);
  const base: StudentMasteryRecord = existing
    ? { ...existing, misconceptions: [...existing.misconceptions] }
    : {
        objectiveId: obj.objectiveId,
        subjectId,
        islandId,
        topic: obj.topic,
        learningObjective: obj.statement,
        attempted: 0,
        correct: 0,
        incorrect: 0,
        hintsUsed: 0,
        totalTimeMs: 0,
        highestDifficulty: 1,
        misconceptions: [],
        masteryScore: 0,
        status: 'needs-revision',
        bossDefeated: false,
        lastPracticedAt: new Date().toISOString(),
      };

  for (const att of attempts) {
    base.attempted += Math.max(1, att.attempts);
    if (att.correct) base.correct += 1;
    if (att.attempts > 1 || !att.correct) {
      base.incorrect += Math.max(att.correct ? att.attempts - 1 : att.attempts, 0);
    }
    if (att.hintUsed) base.hintsUsed += 1;
    base.totalTimeMs += Math.max(0, att.timeSpentMs);
    if (att.correct && att.difficulty > base.highestDifficulty) {
      base.highestDifficulty = att.difficulty as DifficultyTier;
    }
    if (att.misconception && !base.misconceptions.includes(att.misconception)) {
      base.misconceptions.push(att.misconception);
    }
  }

  if (bossDefeated) base.bossDefeated = true;
  base.lastPracticedAt = new Date().toISOString();

  const { score, status } = computeMasteryScore(base);
  base.masteryScore = score;
  base.status = status;
  return base;
}

export function getOverallMasteryScore(records: StudentMasteryRecord[]): number {
  if (records.length === 0) return 0;
  const total = records.reduce((sum, r) => sum + r.masteryScore, 0);
  return Math.round(total / records.length);
}

export function getRecommendedRevisionTopics(records: StudentMasteryRecord[]): StudentMasteryRecord[] {
  return records
    .filter(r => r.status !== 'mastered')
    .sort((a, b) => a.masteryScore - b.masteryScore);
}
