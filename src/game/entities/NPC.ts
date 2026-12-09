import Phaser from 'phaser';

export class NPCEntity {
  readonly sprite: Phaser.GameObjects.Image;
  readonly questMark: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, x: number, y: number, badgeText = '!') {
    this.sprite = scene.add.image(x, y - 52, 'npc-mentor').setDepth(7).setScale(1.05);
    this.questMark = scene.add
      .text(x, y - 122, badgeText, {
        fontFamily: 'Fredoka, sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#ffd93d',
        backgroundColor: '#1b6ce0',
        padding: { x: 10, y: 2 },
        stroke: '#0c3b7a',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(8);

    scene.tweens.add({
      targets: this.questMark,
      y: y - 132,
      duration: 750,
      yoyo: true,
      repeat: -1,
    });
  }
}
