import { getQuestionTutorHint } from '../../ai/tutor';
import { getQuestionExplanation } from '../../learning/engine';
import { getQuestionForDifficulty } from '../../learning/questionBank';
import type {
  BattleQuestionAttempt,
  CurriculumQuestion,
  DifficultyTier,
  Language,
  LearningMode,
  SubjectId,
} from '../../types';

export interface ActiveQuestionSession {
  question: CurriculumQuestion;
  startedAt: number;
  attempts: number;
  hintUsed: boolean;
  hintText: string;
}

/**
 * Connects combat, boss phases, study, practice, and revision modes directly
 * to the Kenyan JSS Curriculum Question Bank without duplicating curriculum data.
 */
export class QuestionCombatBridge {
  private usedIds: string[] = [];
  private active: ActiveQuestionSession | null = null;
  private recordedAttempts: BattleQuestionAttempt[] = [];

  constructor(
    private readonly subjectId: SubjectId,
    private readonly islandId: string,
    private readonly grade: number,
    private readonly language: Language
  ) {}

  nextQuestion(difficulty: DifficultyTier, mode: LearningMode): CurriculumQuestion {
    const q = getQuestionForDifficulty(this.subjectId, this.islandId, difficulty, this.grade, this.usedIds, mode);
    if (!this.usedIds.includes(q.questionId)) {
      this.usedIds.push(q.questionId);
    }
    this.active = {
      question: q,
      startedAt: Date.now(),
      attempts: 0,
      hintUsed: false,
      hintText: '',
    };
    return q;
  }

  getActiveSession(): ActiveQuestionSession | null {
    return this.active;
  }

  requestHint(): { hintText: string; session: ActiveQuestionSession | null } {
    if (!this.active) return { hintText: '', session: null };
    this.active.hintUsed = true;
    this.active.hintText = getQuestionTutorHint(
      this.active.question,
      this.language,
      Math.max(1, this.active.attempts)
    );
    return { hintText: this.active.hintText, session: this.active };
  }

  submitAnswer(optionIndex: number): {
    correct: boolean;
    attemptNumber: number;
    hintUsed: boolean;
    canRetry: boolean;
    feedbackMessage: string;
    hintSuggestion?: string;
    explanation: string;
    attemptRecord?: BattleQuestionAttempt;
  } {
    if (!this.active) {
      throw new Error('No active question session');
    }
    const q = this.active.question;
    this.active.attempts += 1;
    const correct = optionIndex === q.correctAnswer;
    const elapsed = Math.max(400, Date.now() - this.active.startedAt);
    const explanation = getQuestionExplanation(q, this.language);

    if (correct) {
      const record: BattleQuestionAttempt = {
        questionId: q.questionId,
        objectiveId: q.objectiveId,
        topic: q.topic,
        difficulty: q.difficulty,
        attempts: this.active.attempts,
        correct: true,
        hintUsed: this.active.hintUsed,
        timeSpentMs: elapsed,
        misconception: this.active.attempts > 1 ? q.misconceptionTag : undefined,
      };
      this.recordedAttempts.push(record);
      return {
        correct: true,
        attemptNumber: this.active.attempts,
        hintUsed: this.active.hintUsed,
        canRetry: false,
        feedbackMessage:
          this.active.attempts === 1 && !this.active.hintUsed
            ? 'CRITICAL KNOWLEDGE STRIKE! Perfect answer without hints!'
            : 'Great reasoning! Your answer powers your strike!',
        explanation,
        attemptRecord: record,
      };
    }

    // Never reveal the answer immediately after the first wrong attempt
    const hintText = getQuestionTutorHint(q, this.language, this.active.attempts);
    if (this.active.attempts === 1) {
      return {
        correct: false,
        attemptNumber: 1,
        hintUsed: this.active.hintUsed,
        canRetry: true,
        feedbackMessage: "Not quite yet! Check Kito's clue and try another option.",
        hintSuggestion: hintText,
        explanation: '',
      };
    }

    // Second or subsequent wrong attempt: record attempt telemetry and allow recovery/shielded turn
    const failRecord: BattleQuestionAttempt = {
      questionId: q.questionId,
      objectiveId: q.objectiveId,
      topic: q.topic,
      difficulty: q.difficulty,
      attempts: this.active.attempts,
      correct: false,
      hintUsed: true,
      timeSpentMs: elapsed,
      misconception: q.misconceptionTag,
    };
    this.recordedAttempts.push(failRecord);
    return {
      correct: false,
      attemptNumber: this.active.attempts,
      hintUsed: true,
      canRetry: true,
      feedbackMessage: 'Keep learning! Use this clue and guard up before trying again:',
      hintSuggestion: hintText,
      explanation,
      attemptRecord: failRecord,
    };
  }

  getAllAttempts(): BattleQuestionAttempt[] {
    return [...this.recordedAttempts];
  }
}
