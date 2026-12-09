import type { EnemyDef } from '../../types';
import type { EnemyCombat } from './EnemyCombat';

export interface EnemyAIAction {
  kind: 'strike' | 'surge' | 'fortify';
  damage: number;
  shieldGain: number;
  announcement: string;
}

/**
 * Reusable turn & field AI controller for all LearnQuest enemy archetypes.
 */
export class CombatAI {
  decideTurnAction(enemy: EnemyCombat, playerWrongLastTurn: boolean): EnemyAIAction {
    enemy.turnCount += 1;
    const def: EnemyDef = enemy.def;

    // Gentle recovery pressure if student missed a question: softer counter so learning continues smoothly
    const mistakeFactor = playerWrongLastTurn ? 0.75 : 1.0;

    if (def.classId === 'energy-guardian' && enemy.shieldHp === 0 && enemy.turnCount % 3 === 0) {
      const shieldGain = Math.round(enemy.maxShieldHp * 0.6) || 20;
      enemy.shieldHp = Math.min(enemy.maxShieldHp || 25, enemy.shieldHp + shieldGain);
      return {
        kind: 'fortify',
        damage: 0,
        shieldGain,
        announcement: `${def.name} recharges its barrier! Solve an Application question to shatter it!`,
      };
    }

    if (def.classId === 'knowledge-beast' && enemy.hp < enemy.maxHp * 0.5 && enemy.turnCount % 2 === 0) {
      const damage = Math.round(def.attack * 1.25 * mistakeFactor);
      return {
        kind: 'surge',
        damage,
        shieldGain: 0,
        announcement: `${def.name} unleashes a Knowledge Surge for ${damage} DMG!`,
      };
    }

    const damage = Math.round(def.attack * mistakeFactor);
    return {
      kind: 'strike',
      damage,
      shieldGain: 0,
      announcement: `${def.name} strikes for ${damage} DMG!`,
    };
  }
}
