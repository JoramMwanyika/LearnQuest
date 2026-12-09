import Phaser from 'phaser';
import type { PlayerCombatStats, WeaponDef } from '../../types';

export class PlayerEntity {
  readonly container: Phaser.GameObjects.Container;
  readonly sprite: Phaser.GameObjects.Image;
  private weaponG: Phaser.GameObjects.Graphics;
  private shieldBubble: Phaser.GameObjects.Arc;
  private burstAura: Phaser.GameObjects.Arc;
  private homeX: number;
  private homeY: number;

  constructor(scene: Phaser.Scene, x: number, y: number, weapon: WeaponDef) {
    this.homeX = x;
    this.homeY = y;
    this.container = scene.add.container(x, y).setDepth(12);

    this.burstAura = scene.add.circle(0, -10, 56, 0xfef08a, 0).setStrokeStyle(3, 0xfacc15, 0);
    this.shieldBubble = scene.add.circle(0, -10, 54, 0x38bdf8, 0).setStrokeStyle(3, 0x7dd3fc, 0);
    this.sprite = scene.add.image(0, 0, 'alex-sprite').setScale(1.28);
    this.weaponG = scene.add.graphics();
    this.drawWeapon(weapon);

    this.container.add([this.burstAura, this.sprite, this.weaponG, this.shieldBubble]);

    scene.tweens.add({
      targets: this.sprite,
      y: -5,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  drawWeapon(weapon: WeaponDef, glowing = false): void {
    const col = Phaser.Display.Color.HexStringToColor(weapon.colorHex).color;
    const acc = Phaser.Display.Color.HexStringToColor(weapon.accentHex).color;
    this.weaponG.clear();

    if (glowing) {
      this.weaponG.lineStyle(7, acc, 0.45);
      this.weaponG.lineBetween(24, 6, 62, -32);
    }

    if (weapon.kind === 'staff') {
      this.weaponG.lineStyle(6, 0x78350f, 1);
      this.weaponG.lineBetween(26, 22, 42, -34);
      this.weaponG.fillStyle(col, 1).fillCircle(44, -38, 11);
      this.weaponG.fillStyle(acc, 0.95).fillCircle(44, -38, 5);
    } else if (weapon.kind === 'bow') {
      this.weaponG.lineStyle(5, col, 1);
      this.weaponG.beginPath();
      this.weaponG.arc(28, -8, 28, -1.1, 1.1);
      this.weaponG.strokePath();
      this.weaponG.lineStyle(2, acc, 0.9).lineBetween(40, -32, 40, 16);
    } else if (weapon.kind === 'hammer') {
      this.weaponG.lineStyle(6, 0x78350f, 1).lineBetween(24, 18, 46, -22);
      this.weaponG.fillStyle(col, 1).fillRoundedRect(34, -38, 28, 18, 4);
      this.weaponG.fillStyle(acc, 0.9).fillRect(36, -34, 24, 5);
    } else {
      // sword
      this.weaponG.lineStyle(5, 0x78350f, 1).lineBetween(24, 12, 34, 2);
      this.weaponG.fillStyle(0xfbbf24, 1).fillRect(28, -4, 14, 6);
      this.weaponG.fillStyle(col, 1).fillTriangle(34, -2, 66, -38, 42, -10);
      this.weaponG.fillStyle(acc, 0.85).fillTriangle(36, -4, 60, -32, 40, -10);
    }
  }

  syncState(stats: PlayerCombatStats, weapon: WeaponDef): void {
    const burstReady = stats.specialCharge >= 100;
    this.drawWeapon(weapon, burstReady);
    this.burstAura.setFillStyle(0xfef08a, burstReady ? 0.16 : 0);
    this.burstAura.setStrokeStyle(3, 0xfacc15, burstReady ? 0.85 : 0);

    const hasShield = stats.shieldHitsRemaining > 0;
    this.shieldBubble.setFillStyle(0x38bdf8, hasShield ? 0.18 : 0);
    this.shieldBubble.setStrokeStyle(3.5, 0x7dd3fc, hasShield ? 0.9 : 0);
  }

  playAttackAnimation(
    scene: Phaser.Scene,
    targetX: number,
    targetY: number,
    weapon: WeaponDef,
    isSpecial: boolean,
    onImpact: () => void
  ): void {
    const accCol = Phaser.Display.Color.HexStringToColor(weapon.accentHex).color;
    const col = Phaser.Display.Color.HexStringToColor(weapon.colorHex).color;

    if (weapon.kind === 'bow' || weapon.kind === 'staff') {
      // Ranged magic/arrow attack + recoil
      scene.tweens.add({
        targets: this.container,
        x: this.homeX + 26,
        duration: 160,
        yoyo: true,
        ease: 'Cubic.easeOut',
      });
      const proj = scene.add.circle(this.homeX + 46, this.homeY - 14, isSpecial ? 18 : 11, accCol, 0.95)
        .setStrokeStyle(3, col)
        .setDepth(16);
      scene.tweens.add({
        targets: proj,
        x: targetX,
        y: targetY - 12,
        scale: isSpecial ? 1.7 : 1.15,
        duration: 280,
        ease: 'Cubic.easeIn',
        onComplete: () => {
          proj.destroy();
          this.spawnImpactRing(scene, targetX, targetY - 12, accCol, isSpecial);
          onImpact();
        },
      });
      return;
    }

    // Melee lunge & slash arc
    scene.tweens.add({
      targets: this.container,
      x: targetX - 95,
      y: targetY + 4,
      duration: 220,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        const slash = scene.add.arc(targetX - 18, targetY - 14, isSpecial ? 68 : 48, 220, 380, false, accCol, 0.85)
          .setDepth(16);
        scene.tweens.add({
          targets: slash,
          scale: 1.45,
          alpha: 0,
          duration: 240,
          onComplete: () => slash.destroy(),
        });
        this.spawnImpactRing(scene, targetX, targetY - 14, accCol, isSpecial);
        onImpact();

        scene.tweens.add({
          targets: this.container,
          x: this.homeX,
          y: this.homeY,
          duration: 280,
          ease: 'Cubic.easeInOut',
        });
      },
    });
  }

  private spawnImpactRing(scene: Phaser.Scene, x: number, y: number, color: number, large: boolean): void {
    const ring = scene.add.circle(x, y, large ? 28 : 18, color, 0.45)
      .setStrokeStyle(4, 0xffffff, 0.9)
      .setDepth(17);
    scene.tweens.add({
      targets: ring,
      scale: large ? 2.6 : 1.8,
      alpha: 0,
      duration: 320,
      onComplete: () => ring.destroy(),
    });
  }

  playHitReaction(scene: Phaser.Scene, blocked: boolean): void {
    this.sprite.setTint(blocked ? 0x7dd3fc : 0xfca5a5);
    scene.tweens.add({
      targets: this.container,
      x: this.homeX - 16,
      duration: 90,
      yoyo: true,
      repeat: 1,
      onComplete: () => {
        this.sprite.clearTint();
        this.container.x = this.homeX;
      },
    });
  }
}
