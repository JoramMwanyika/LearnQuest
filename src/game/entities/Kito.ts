import Phaser from 'phaser';

export class KitoEntity {
  readonly container: Phaser.GameObjects.Container;
  readonly sprite: Phaser.GameObjects.Image;
  private bubbleBg: Phaser.GameObjects.Rectangle;
  private bubbleText: Phaser.GameObjects.Text;
  private homeX: number;
  private homeY: number;
  private hideTimer?: Phaser.Time.TimerEvent;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.homeX = x;
    this.homeY = y;
    this.container = scene.add.container(x, y).setDepth(20);
    this.sprite = scene.add.image(0, 0, 'kito-sprite').setScale(0.95);

    this.bubbleBg = scene.add.rectangle(0, -76, 280, 52, 0xfff8dc, 0.96)
      .setStrokeStyle(2.5, 0xc97b1e)
      .setVisible(false);
    this.bubbleText = scene.add.text(0, -76, '', {
      fontFamily: 'Nunito, sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#2c1704',
      align: 'center',
      wordWrap: { width: 258 },
    }).setOrigin(0.5).setVisible(false);

    this.container.add([this.sprite, this.bubbleBg, this.bubbleText]);

    // Idle flying bob
    scene.tweens.add({
      targets: this.sprite,
      y: -9,
      angle: { from: -3, to: 3 },
      duration: 950,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  react(
    scene: Phaser.Scene,
    mood: 'encourage' | 'hint' | 'celebrate' | 'sympathize' | 'warn',
    message: string,
    targetX?: number,
    targetY?: number
  ): void {
    const strokeColors: Record<typeof mood, number> = {
      encourage: 0x0ea5e9,
      hint: 0xf59e0b,
      celebrate: 0x22c55e,
      sympathize: 0xa855f7,
      warn: 0xef4444,
    };

    const clipped = message.length > 105 ? `${message.slice(0, 102)}...` : message;
    this.bubbleText.setText(clipped);
    const bounds = this.bubbleText.getBounds();
    this.bubbleBg.setSize(Math.max(190, bounds.width + 24), Math.max(44, bounds.height + 16));
    this.bubbleBg.setStrokeStyle(2.5, strokeColors[mood]);
    this.bubbleBg.setVisible(true);
    this.bubbleText.setVisible(true);

    if (targetX !== undefined && targetY !== undefined) {
      scene.tweens.add({
        targets: this.container,
        x: targetX,
        y: targetY,
        duration: 420,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          scene.time.delayedCall(1500, () => {
            if (!scene.sys.isActive()) return;
            scene.tweens.add({
              targets: this.container,
              x: this.homeX,
              y: this.homeY,
              duration: 500,
              ease: 'Sine.easeInOut',
            });
          });
        },
      });
    } else if (mood === 'celebrate') {
      scene.tweens.add({ targets: this.sprite, scale: 1.18, duration: 220, yoyo: true, repeat: 1 });
    }

    if (this.hideTimer) this.hideTimer.remove(false);
    this.hideTimer = scene.time.delayedCall(4200, () => {
      if (!scene.sys.isActive()) return;
      this.bubbleBg.setVisible(false);
      this.bubbleText.setVisible(false);
    });
  }
}
