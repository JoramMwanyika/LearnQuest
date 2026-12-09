import Phaser from 'phaser';
import type { EnemyDef } from '../../types';
import { HealthBar } from '../ui/HealthBar';

export class EnemyEntity {
  readonly container: Phaser.GameObjects.Container;
  readonly sprite: Phaser.GameObjects.Image;
  readonly hpBar: HealthBar;
  private shieldAura: Phaser.GameObjects.Arc;
  private homeX: number;
  private homeY: number;

  // Exploration field AI state
  originX: number;
  patrolDir = 1;

  constructor(scene: Phaser.Scene, x: number, y: number, readonly def: EnemyDef, showBar = true) {
    this.homeX = x;
    this.homeY = y;
    this.originX = x;
    this.container = scene.add.container(x, y).setDepth(11);

    this.shieldAura = scene.add
      .circle(0, -10, 52, def.accentColor, def.hasShield ? 0.16 : 0)
      .setStrokeStyle(3, def.accentColor, def.hasShield ? 0.85 : 0);

    const tex = scene.textures.exists(def.spriteKey) ? def.spriteKey : 'critter-urchin';
    this.sprite = scene.add.image(0, 0, tex).setScale(showBar ? 1.45 : 1.15);

    this.hpBar = new HealthBar(scene, 0, -68, 120, 12, def.maxHp, def.shieldHp ?? 0, 0xef4444);
    this.hpBar.container.setVisible(showBar);

    this.container.add([this.shieldAura, this.sprite, this.hpBar.container]);

    scene.tweens.add({
      targets: this.sprite,
      y: -6,
      duration: 850,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  updatePatrolAI(playerX: number, playerY: number, dt: number): { engaged: boolean } {
    const dist = Phaser.Math.Distance.Between(this.container.x, this.container.y, playerX, playerY);
    if (dist < 56) {
      return { engaged: true };
    }
    if (dist < this.def.detectRadius && Math.abs(playerY - this.container.y) < 95) {
      // Chase player!
      const dir = playerX < this.container.x ? -1 : 1;
      this.container.x += dir * this.def.chaseSpeed * dt;
      this.sprite.setFlipX(dir < 0);
    } else {
      // Patrol near origin
      this.container.x += this.patrolDir * this.def.patrolSpeed * dt;
      if (this.container.x > this.originX + 95) this.patrolDir = -1;
      if (this.container.x < this.originX - 95) this.patrolDir = 1;
      this.sprite.setFlipX(this.patrolDir < 0);
    }
    return { engaged: false };
  }

  syncHealth(hp: number, maxHp: number, shieldHp: number, maxShieldHp: number): void {
    this.hpBar.updateValues(hp, maxHp, shieldHp, maxShieldHp);
    const shielded = shieldHp > 0;
    this.shieldAura.setFillStyle(this.def.accentColor, shielded ? 0.18 : 0);
    this.shieldAura.setStrokeStyle(3, this.def.accentColor, shielded ? 0.88 : 0);
  }

  playHitReaction(scene: Phaser.Scene): void {
    this.sprite.setTint(0xffffff);
    scene.tweens.add({
      targets: this.container,
      x: this.homeX + 18,
      duration: 85,
      yoyo: true,
      repeat: 1,
      onComplete: () => {
        this.sprite.clearTint();
        this.container.x = this.homeX;
      },
    });
  }

  playAttackAnimation(scene: Phaser.Scene, targetX: number, targetY: number, onHit: () => void): void {
    scene.tweens.add({
      targets: this.container,
      x: targetX + 95,
      y: targetY + 4,
      duration: 210,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        onHit();
        scene.tweens.add({
          targets: this.container,
          x: this.homeX,
          y: this.homeY,
          duration: 260,
          ease: 'Cubic.easeInOut',
        });
      },
    });
  }

  playDefeat(scene: Phaser.Scene, onDone?: () => void): void {
    scene.tweens.add({
      targets: this.container,
      scale: 0.2,
      alpha: 0,
      angle: 28,
      duration: 420,
      ease: 'Cubic.easeIn',
      onComplete: () => onDone?.(),
    });
  }
}
