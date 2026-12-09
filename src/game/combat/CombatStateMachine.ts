import type { CombatPhaseState, CombatTransitionResult } from './combatInternalTypes';

const ALLOWED_TRANSITIONS: Record<CombatPhaseState, CombatPhaseState[]> = {
  EXPLORATION: ['ENCOUNTER', 'BOSS_INTRO'],
  BOSS_INTRO: ['QUESTION', 'ENCOUNTER'],
  ENCOUNTER: ['QUESTION', 'BOSS_INTRO'],
  QUESTION: ['ANSWER_FEEDBACK', 'DEFEAT'],
  ANSWER_FEEDBACK: ['QUESTION', 'PLAYER_ATTACK', 'FINISHING_MOVE', 'ENEMY_TURN', 'NEXT_CHALLENGE'],
  PLAYER_ATTACK: ['ENEMY_REACTION', 'PHASE_TRANSITION', 'VICTORY'],
  ENEMY_REACTION: ['PHASE_TRANSITION', 'ENEMY_TURN', 'NEXT_CHALLENGE', 'VICTORY'],
  PHASE_TRANSITION: ['QUESTION', 'ENEMY_TURN'],
  ENEMY_TURN: ['NEXT_CHALLENGE', 'DEFEAT'],
  FINISHING_MOVE: ['VICTORY'],
  NEXT_CHALLENGE: ['QUESTION', 'VICTORY', 'DEFEAT'],
  VICTORY: ['EXPLORATION'],
  DEFEAT: ['EXPLORATION', 'ENCOUNTER'],
};

/**
 * Finite state machine that enforces single-submission locks during battle.
 * Prevents double attacks, duplicate answer submissions, and duplicate reward claims.
 */
export class CombatStateMachine {
  private current: CombatPhaseState = 'EXPLORATION';
  private answerLocked = false;
  private rewardClaimed = false;

  get state(): CombatPhaseState {
    return this.current;
  }

  get isAnswerLocked(): boolean {
    return this.answerLocked || this.current !== 'QUESTION';
  }

  get hasClaimedReward(): boolean {
    return this.rewardClaimed;
  }

  lockAnswer(): boolean {
    if (this.current !== 'QUESTION' || this.answerLocked) return false;
    this.answerLocked = true;
    return true;
  }

  unlockAnswerForRetry(): void {
    if (this.current === 'QUESTION') {
      this.answerLocked = false;
    }
  }

  markRewardClaimed(): boolean {
    if (this.rewardClaimed) return false;
    this.rewardClaimed = true;
    return true;
  }

  transition(to: CombatPhaseState): CombatTransitionResult {
    if (this.current === to) {
      return { allowed: true, state: this.current };
    }
    const valid = ALLOWED_TRANSITIONS[this.current] ?? [];
    if (!valid.includes(to)) {
      return {
        allowed: false,
        state: this.current,
        reason: `Illegal combat transition ${this.current} -> ${to}`,
      };
    }
    this.current = to;
    if (to === 'QUESTION') {
      this.answerLocked = false;
    }
    if (to === 'ENCOUNTER' || to === 'BOSS_INTRO') {
      this.rewardClaimed = false;
      this.answerLocked = false;
    }
    return { allowed: true, state: this.current };
  }

  reset(initial: CombatPhaseState = 'ENCOUNTER'): void {
    this.current = initial;
    this.answerLocked = false;
    this.rewardClaimed = false;
  }
}
