import type { PlayerCombatStats, PlayerInventoryState, WeaponDef } from '../../types';
import { RELIC_REGISTRY, getShieldById, getWeaponById } from './WeaponSystem';
import { calculateEnemyAttackDamage } from './DamageSystem';

export function computeLevelFromXp(xp: number): number {
  return Math.max(1, Math.floor(xp / 100) + 1);
}

export class PlayerCombat {
  private stats: PlayerCombatStats;

  constructor(xp: number, masteryScore: number, inventory: PlayerInventoryState) {
    const level = computeLevelFromXp(xp);
    const weapon = getWeaponById(inventory.equippedWeaponId);
    const weaponLevel = inventory.weaponLevels[weapon.id] ?? 1;
    const shield = getShieldById(inventory.equippedShieldId);
    const relicBonus = RELIC_REGISTRY.filter(r => inventory.ownedRelicIds.includes(r.id)).reduce(
      (acc, r) => ({ atk: acc.atk + r.bonusAttack, def: acc.def + r.bonusDefense }),
      { atk: 0, def: 0 }
    );
    const maxHp = 110 + (level - 1) * 14 + relicBonus.def * 2;

    this.stats = {
      hp: maxHp,
      maxHp,
      energy: 60,
      maxEnergy: 100,
      xp,
      level,
      attackPower: 10 + (level - 1) * 3 + relicBonus.atk,
      defense: 8 + (level - 1) * 2 + relicBonus.def + (inventory.shieldLevel - 1) * 3,
      equippedWeaponId: weapon.id,
      weaponLevel,
      comboCount: 0,
      maxCombo: 0,
      specialCharge: 0,
      masteryScore,
      shieldHitsRemaining: 0,
      shieldReductionPct: Math.min(85, shield.reductionPct + (inventory.shieldLevel - 1) * 5),
    };
  }

  getStats(): PlayerCombatStats {
    return { ...this.stats };
  }

  getEquippedWeapon(): WeaponDef {
    return getWeaponById(this.stats.equippedWeaponId);
  }

  setComboAndCharge(combo: number, maxCombo: number, specialCharge: number): void {
    this.stats.comboCount = combo;
    this.stats.maxCombo = maxCombo;
    this.stats.specialCharge = specialCharge;
  }

  gainEnergy(amount: number): void {
    this.stats.energy = Math.min(this.stats.maxEnergy, this.stats.energy + amount);
  }

  activateWisdomShield(inventory: PlayerInventoryState): { activated: boolean; hits: number; reductionPct: number } {
    if (this.stats.energy < 20) {
      return { activated: false, hits: 0, reductionPct: this.stats.shieldReductionPct };
    }
    const shield = getShieldById(inventory.equippedShieldId);
    this.stats.energy -= 20;
    this.stats.shieldHitsRemaining = shield.hitsAbsorbed + Math.floor((inventory.shieldLevel - 1) / 2);
    this.stats.shieldReductionPct = Math.min(85, shield.reductionPct + (inventory.shieldLevel - 1) * 5);
    return {
      activated: true,
      hits: this.stats.shieldHitsRemaining,
      reductionPct: this.stats.shieldReductionPct,
    };
  }

  applyHeal(amount: number): number {
    const before = this.stats.hp;
    this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + amount);
    return this.stats.hp - before;
  }

  takeDamage(rawDamage: number): { finalDamage: number; blockedAmount: number; defeated: boolean } {
    const res = calculateEnemyAttackDamage(
      rawDamage,
      this.stats.defense,
      this.stats.shieldHitsRemaining,
      this.stats.shieldReductionPct
    );
    if (res.shieldUsed && this.stats.shieldHitsRemaining > 0) {
      this.stats.shieldHitsRemaining -= 1;
    }
    this.stats.hp = Math.max(0, this.stats.hp - res.finalDamage);
    return {
      finalDamage: res.finalDamage,
      blockedAmount: res.blockedAmount,
      defeated: this.stats.hp <= 0,
    };
  }
}
