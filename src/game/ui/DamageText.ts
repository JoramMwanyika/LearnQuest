import Phaser from 'phaser';

export function spawnDamageText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  options?: { isCritical?: boolean; isHeal?: boolean; isBlocked?: boolean }
): void {
  const color = options?.isHeal
    ? '#4ade80'
    : options?.isBlocked
      ? '#7dd3fc'
      : options?.isCritical
        ? '#fde047'
        : '#ff6b6b';

  const txt = scene.add
    .text(x, y, text, {
      fontFamily: 'Fredoka, sans-serif',
      fontSize: options?.isCritical ? '28px' : '22px',
      fontStyle: 'bold',
      color,
      stroke: '#1e1b4b',
      strokeThickness: 5,
    })
    .setOrigin(0.5)
    .setDepth(30)
    .setScale(options?.isCritical ? 1.2 : 0.95);

  scene.tweens.add({
    targets: txt,
    y: y - 56,
    scale: options?.isCritical ? 1.38 : 1.08,
    alpha: 0,
    duration: 950,
    ease: 'Cubic.easeOut',
    onComplete: () => txt.destroy(),
  });
}
