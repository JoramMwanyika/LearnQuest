import type { CombatPhaseState } from './combatInternalTypes';
import type {
  BattleQuestionAttempt,
  BossDef,
  CurriculumQuestion,
  EnemyDef,
  PlayerCombatStats,
  PostBattleSummary,
} from '../../types';

export type { CombatPhaseState };

export interface CombatEvents {
  'state:changed': { from: CombatPhaseState; to: CombatPhaseState };
  'player:stats': PlayerCombatStats;
  'enemy:updated': { hp: number; maxHp: number; shieldHp: number; maxShieldHp: number; name: string; phase?: number; totalPhases?: number };
  'question:presented': {
    question: CurriculumQuestion;
    actionIntent: 'attack' | 'shield' | 'burst' | 'boss-phase';
    attemptNumber: number;
    timeLimitSec?: number;
  };
  'answer:evaluated': {
    correct: boolean;
    attemptNumber: number;
    isCritical: boolean;
    explanation: string;
    feedbackMessage: string;
    hint?: string;
    damageDealt: number;
  };
  'combat:damage': {
    target: 'player' | 'enemy';
    amount: number;
    blockedAmount?: number;
    isCritical?: boolean;
    label?: string;
  };
  'kito:react': {
    mood: 'encourage' | 'hint' | 'celebrate' | 'sympathize' | 'warn';
    message: string;
    speakText?: string;
  };
  'boss:phase': {
    phase: number;
    title: string;
    telegraphText: string;
    kitoWarning: string;
    shieldAmount: number;
  };
  'battle:ended': PostBattleSummary;
  'attempt:recorded': BattleQuestionAttempt;
}

type Listener<T> = (payload: T) => void;

export class CombatEventBus {
  private listeners = new Map<keyof CombatEvents, Set<Listener<never>>>();

  on<K extends keyof CombatEvents>(event: K, fn: Listener<CombatEvents[K]>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(fn as Listener<never>);
    return () => {
      set?.delete(fn as Listener<never>);
    };
  }

  emit<K extends keyof CombatEvents>(event: K, payload: CombatEvents[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const fn of [...set]) {
      (fn as Listener<CombatEvents[K]>)(payload);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}

export interface BattleLaunchPayload {
  subjectId: import('../../types').SubjectId;
  island: import('../../types').Island;
  islandIndex: number;
  grade: number;
  language: import('../../types').Language;
  xp: number;
  enemy?: EnemyDef;
  boss?: BossDef;
  stageIndex: number;
  isBoss: boolean;
  stageEnemyIds?: string[];
}
