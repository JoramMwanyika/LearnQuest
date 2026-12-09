import Phaser from 'phaser';

export class HealthBar {
  readonly container: Phaser.GameObjects.Container;
  private bg: Phaser.GameObjects.Rectangle;
  private hpFill: Phaser.GameObjects.Rectangle;
  private shieldFill: Phaser.GameObjects.Rectangle;
  private label: Phaser.GameObjects.Text;
  private readonly barWidth: number;
  private readonly barHeight: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    width: number,
    height: number,
    maxHp: number,
    maxShield: number,
    fillColor = 0x22c55e
  ) {
    this.barWidth = width;
    this.barHeight = height;
    this.container = scene.add.container(x, y);

    this.bg = scene.add
      .rectangle(0, 0, width + 4, height + 4, 0x0f172a, 0.85)
      .setStrokeStyle(2, 0xfde047, 0.9);
    this.hpFill = scene.add
      .rectangle(-width / 2, 0, width, height, fillColor, 1)
      .setOrigin(0, 0.5);
    this.shieldFill = scene.add
      .rectangle(-width / 2, height / 2 + 4, width, 4, 0x38bdf8, 1)
      .setOrigin(0, 0.5)
      .setVisible(maxShield > 0);
    this.label = scene.add
      .text(0, 0, `${maxHp}/${maxHp}`, {
        fontFamily: 'Fredoka, sans-serif',
        fontSize: `${Math.max(10, height - 1)}px`,
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#09111f',
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    this.container.add([this.bg, this.hpFill, this.shieldFill, this.label]);
  }

  updateValues(hp: number, maxHp: number, shieldHp = 0, maxShield = 0): void {
    const pct = Phaser.Math.Clamp(hp / Math.max(1, maxHp), 0, 1);
    this.hpFill.displayWidth = Math.max(0, this.barWidth * pct);
    this.label.setText(shieldHp > 0 ? `${hp}/${maxHp} (+${shieldHp} SHD)` : `${hp}/${maxHp}`);

    if (maxShield > 0 && shieldHp > 0) {
      this.shieldFill.setVisible(true);
      this.shieldFill.displayWidth = Math.max(0, this.barWidth * Phaser.Math.Clamp(shieldHp / maxShield, 0, 1));
    } else {
      this.shieldFill.setVisible(false);
    }
  }
}
