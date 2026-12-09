import type Phaser from 'phaser';

export type ZombieArchetype = 'walker' | 'leaper' | 'brute' | 'spitter' | 'boss';

export interface ZombieBrawlerActor {
  id: string;
  archetype: ZombieArchetype;
  name: string;
  container: Phaser.GameObjects.Container;
  bodyG: Phaser.GameObjects.Graphics;
  hpBarBg: Phaser.GameObjects.Rectangle;
  hpBarFill: Phaser.GameObjects.Rectangle;
  shieldRing?: Phaser.GameObjects.Arc;
  telegraph?: Phaser.GameObjects.Text;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  shieldHp: number;
  maxShieldHp: number;
  facing: 1 | -1;
  walkPhase: number;
  hurtTimer: number;
  attackCooldown: number;
  windupTimer: number;
  isWindingUp: boolean;
  isDead: boolean;
  rewardGems: number;
  accentColor: number;
  attackDamage: number;
  speed: number;
}

export interface PickupOrb {
  sprite: Phaser.GameObjects.Arc;
  label: Phaser.GameObjects.Text;
  x: number;
  y: number;
  vy: number;
  kind: 'hp' | 'gem' | 'energy';
  amount: number;
  collected: boolean;
}

export interface ArenaProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromPlayer: boolean;
  damage: number;
  pierce: boolean;
  hitIds: Set<string>;
  visual: Phaser.GameObjects.Arc;
  lifeMs: number;
}
