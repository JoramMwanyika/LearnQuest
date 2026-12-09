import Phaser from 'phaser';

export class ComboMeter {
  readonly container: Phaser.GameObjects.Container;
  private bg: Phaser.GameObjects.Rectangle;
  private fill: Phaser.GameObjects.Rectangle;
  private comboLabel: Phaser.GameObjects.Text;
  private chargeLabel: Phaser.GameObjects.Text;
  private readonly barW = 210;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.container = scene.add.container(x, y).setDepth(24);
    this.bg = scene.add.rectangle(0, 0, this.barW + 10, 34, 0x1e293b, 0.9)
      .setStrokeStyle(2, 0xf59e0b, 0.9);
    this.fill = scene.add.rectangle(-this.barW / 2, 7, 0, 10, 0xfacc15, 1).setOrigin(0, 0.5);

    this.comboLabel = scene.add.text(-this.barW / 2, -8, 'COMBO x0', {
      fontFamily: 'Fredoka, sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#fde047',
    }).setOrigin(0, 0.5);

    this.chargeLabel = scene.add.text(this.barW / 2, -8, 'BURST 0%', {
      fontFamily: 'Fredoka, sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#bae6fd',
    }).setOrigin(1, 0.5);

    this.container.add([this.bg, this.fill, this.comboLabel, this.chargeLabel]);
  }

  update(combo: number, specialCharge: number): void {
    this.comboLabel.setText(`COMBO x${combo}`);
    const pct = Phaser.Math.Clamp(specialCharge / 100, 0, 1);
    this.fill.displayWidth = this.barW * pct;
    const ready = specialCharge >= 100;
    this.fill.setFillStyle(ready ? 0xf97316 : 0xfacc15, 1);
    this.chargeLabel.setText(ready ? 'BURST READY!' : `BURST ${specialCharge}%`);
    this.chargeLabel.setColor(ready ? '#fef08a' : '#bae6fd');
  }
}
