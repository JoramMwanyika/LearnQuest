import type { PlayerCombatStats } from '../../types';
import { getShieldById } from './WeaponSystem';

export type AbilityId = 'knowledge-strike' | 'wisdom-shield' | 'mastery-burst' | 'kito-blessing';

export interface AbilityState {
  id: AbilityId;
  name: string;
  energyCost: number;
  available: boolean;
  reason?: string;
}

export class AbilitySystem {
  getAbilityStates(stats: PlayerCombatStats, shieldId: string): AbilityState[] {
    const shield = getShieldById(shieldId);
    return [
      {
        id: 'knowledge-strike',
        name: 'Knowledge Strike',
        energyCost: 0,
        available: true,
      },
      {
        id: 'wisdom-shield',
        name: shield.name,
        energyCost: 20,
        available: stats.energy >= 20,
        reason: stats.energy < 20 ? 'Need 20 Energy' : undefined,
      },
      {
        id: 'mastery-burst',
        name: 'Mastery Burst',
        energyCost: 0,
        available: stats.specialCharge >= 100,
        reason: stats.specialCharge < 100 ? `Charge ${stats.specialCharge}/100` : undefined,
      },
      {
        id: 'kito-blessing',
        name: "Kito's Blessing",
        energyCost: 0,
        available: true,
      },
    ];
  }
}
