import Phaser from 'phaser';
import type { BossDef } from '../../types';
import { HealthBar } from '../ui/HealthBar';

export class BossEntity {
  readonly container: Phaser.GameObjects.Container;
  readonly sprite: Phaser.GameObjects.Image;
  readonly hpBar: HealthBar;
  private aura: Phaser.GameObjects.Arc;
  private shieldRing: Phaser.GameObjects.Arc;
  private homeX: number;
  private homeY: number;

  constructor(scene: Phaser.Scene, x: number, y: number, readonly def: BossDef) {
    this.homeX = x;
    this.homeY = y;
    this.container = scene.add.container(x + 280, y - 40).setDepth(11).setAlpha(0);

    this.aura = scene.add.circle(0, -18, 84, def.accentColor, 0.2).setStrokeStyle(3, 0xfde047, 0.65);
    this.shieldRing = scene.add.circle(0, -18, 76, 0x38bdf8, 0).setStrokeStyle(4, 0x7dd3fc, 0);
    const tex = scene.textures.exists('boss-master') ? 'boss-master' : 'critter-crab';
    this.sprite = scene.add.image(0, 0, tex).setScale(1.65).setTint(def.accentColor);
    this.hpBar = new HealthBar(scene, 0, -110, 175, 14, def.maxHp, 0, 0xf59e0b);

    this.container.add([this.aura, this.sprite, this.shieldRing, this.hpBar.container]);

    // Boss dramatic entrance
    scene.tweens.add({
      targets: this.container,
      x,
      y,
      alpha: 1,
      duration: 750,
      ease: 'Back.easeOut',
    });

    scene.tweens.add({
      targets: this.aura,
      scale: 1.12,
      alpha: 0.32,
      duration: 1100,
      yoyo: true,
      repeat: -1,
    });
  }

  syncHealth(hp: number, maxHp: number, shieldHp: number, maxShieldHp: number): void {
    this.hpBar.updateValues(hp, maxHp, shieldHp, maxShieldHp);
    const shielded = shieldHp > 0;
    this.shieldRing.setFillStyle(0x38bdf8, shielded ? 0.22 : 0);
    this.shieldRing.setStrokeStyle(4, 0x7dd3fc, shielded ? 0.92 : 0);
  }

  playPhaseShift(scene: Phaser.Scene): void {
    scene.cameras.main.shake(220, 0.008);
    scene.tweens.add({
      targets: this.container,
      scale: 1.16,
      duration: 240,
      yoyo: true,
      ease: 'Sine.easeInOut',
    });
  }

  playHitReaction(scene: Phaser.Scene): void {
    this.sprite.setTint(0xffffff);
    scene.tweens.add({
      targets: this.container,
      x: this.homeX + 20,
      duration: 90,
      yoyo: true,
      repeat: 1,
      onComplete: () => {
        this.sprite.setTint(this.def.accentColor);
        this.container.x = this.homeX;
      },
    });
  }

  playBossAttack(scene: Phaser.Scene, targetX: number, targetY: number, onHit: () => void): void {
    const orb = scene.add.circle(this.homeX - 40, this.homeY - 22, 18, this.def.accentColor, 0.92)
      .setStrokeStyle(3, 0xfef08a)
      .setDepth(16);
    scene.tweens.add({
      targets: orb,
      x: targetX,
      y: targetY - 12,
      scale: 1.5,
      duration: 320,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        orb.destroy();
        onHit();
      },
    });
  }

  playDefeat(scene: Phaser.Scene, onDone?: () => void): void {
    scene.cameras.main.flash(320, 255, 240, 180);
    scene.tweens.add({
      targets: this.container,
      scale: 0.15,
      alpha: 0,
      y: this.homeY - 60,
      duration: 620,
      ease: 'Cubic.easeIn',
      onComplete: () => onDone?.(),
    });
  }
}
