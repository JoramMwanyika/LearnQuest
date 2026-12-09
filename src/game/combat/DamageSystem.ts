import type { DifficultyTier, PlayerCombatStats, WeaponDef } from '../../types';
import { computeWeaponDamage } from './WeaponSystem';

export interface DamageCalculationInput {
  weapon: WeaponDef;
  stats: PlayerCombatStats;
  difficulty: DifficultyTier;
  hintUsed: boolean;
  attemptsOnQuestion: number;
  isBurst: boolean;
  enemyShieldRemaining: number;
}

export interface DamageCalculationResult {
  totalDamage: number;
  shieldDamage: number;
  hpDamage: number;
  isCritical: boolean;
}

export function calculatePlayerAttackDamage(input: DamageCalculationInput): DamageCalculationResult {
  const baseWeapon = computeWeaponDamage(input.weapon, input.stats.weaponLevel, input.isBurst);
  const diffMultiplier = 1 + (input.difficulty - 1) * 0.14;
  const comboMultiplier = 1 + Math.min(0.6, input.stats.comboCount * 0.12);
  const isCritical = !input.hintUsed && input.attemptsOnQuestion === 1;
  const critAdd = isCritical ? input.weapon.critBonus : 0;

  const raw = Math.round((baseWeapon + input.stats.attackPower * 0.4 + critAdd) * diffMultiplier * comboMultiplier);
  const totalDamage = Math.max(12, raw);

  if (input.enemyShieldRemaining > 0) {
    // Mastery burst & application+ pierce enemy shields efficiently
    const pierceFactor = input.isBurst || input.difficulty >= 3 ? 1.5 : 1.0;
    const shieldCrack = Math.round(totalDamage * pierceFactor);
    const shieldDamage = Math.min(input.enemyShieldRemaining, shieldCrack);
    const overflow = Math.max(0, Math.round((shieldCrack - input.enemyShieldRemaining) * 0.65));
    return { totalDamage, shieldDamage, hpDamage: overflow, isCritical };
  }

  return {
    totalDamage,
    shieldDamage: 0,
    hpDamage: totalDamage,
    isCritical,
  };
}

export function calculateEnemyAttackDamage(
  rawEnemyAttack: number,
  playerDefense: number,
  shieldHitsRemaining: number,
  shieldReductionPct: number
): { finalDamage: number; blockedAmount: number; shieldUsed: boolean } {
  const afterDef = Math.max(4, rawEnemyAttack - Math.round(playerDefense * 0.35));
  if (shieldHitsRemaining > 0) {
    const blocked = Math.round((afterDef * shieldReductionPct) / 100);
    return {
      finalDamage: Math.max(2, afterDef - blocked),
      blockedAmount: blocked,
      shieldUsed: true,
    };
  }
  return { finalDamage: afterDef, blockedAmount: 0, shieldUsed: false };
}
