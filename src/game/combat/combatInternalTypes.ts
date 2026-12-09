export type CombatPhaseState =
  | 'EXPLORATION'
  | 'BOSS_INTRO'
  | 'ENCOUNTER'
  | 'QUESTION'
  | 'ANSWER_FEEDBACK'
  | 'PLAYER_ATTACK'
  | 'ENEMY_REACTION'
  | 'PHASE_TRANSITION'
  | 'ENEMY_TURN'
  | 'FINISHING_MOVE'
  | 'NEXT_CHALLENGE'
  | 'VICTORY'
  | 'DEFEAT';

export interface CombatTransitionResult {
  allowed: boolean;
  state: CombatPhaseState;
  reason?: string;
}
