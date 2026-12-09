import Phaser from 'phaser';
import type { AbilityId } from '../combat/AbilitySystem';
import type { PlayerCombatStats } from '../../types';

interface AbilityButtonRef {
  id: AbilityId;
  bg: Phaser.GameObjects.Rectangle;
  label: Phaser.GameObjects.Text;
  sub: Phaser.GameObjects.Text;
}

export class AbilityBar {
  readonly container: Phaser.GameObjects.Container;
  private buttons: AbilityButtonRef[] = [];

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    onSelect: (id: AbilityId) => void
  ) {
    this.container = scene.add.container(x, y).setDepth(26);
    const defs: { id: AbilityId; title: string; sub: string; fill: number; stroke: number }[] = [
      { id: 'knowledge-strike', title: '⚔️ Strike', sub: 'Weapon Atk', fill: 0x1d4ed8, stroke: 0x93c5fd },
      { id: 'wisdom-shield', title: '🛡️ Shield', sub: '20 EN', fill: 0x0369a1, stroke: 0x7dd3fc },
      { id: 'mastery-burst', title: '⚡ Burst', sub: '100% Charge', fill: 0xb45309, stroke: 0xfde047 },
      { id: 'kito-blessing', title: '🦉 Kito Hint', sub: 'Voice + Tip', fill: 0x6d28d9, stroke: 0xe9d5ff },
    ];

    const btnW = 104;
    const gap = 8;
    const totalW = defs.length * btnW + (defs.length - 1) * gap;

    defs.forEach((d, idx) => {
      const bx = -totalW / 2 + idx * (btnW + gap) + btnW / 2;
      const bg = scene.add.rectangle(bx, 0, btnW, 44, d.fill, 0.94)
        .setStrokeStyle(2, d.stroke, 0.95)
        .setInteractive({ useHandCursor: true });

      const label = scene.add.text(bx, -7, d.title, {
        fontFamily: 'Fredoka, sans-serif',
        fontSize: '12.5px',
        fontStyle: 'bold',
        color: '#ffffff',
      }).setOrigin(0.5);

      const sub = scene.add.text(bx, 11, d.sub, {
        fontFamily: 'Nunito, sans-serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fef3c7',
      }).setOrigin(0.5);

      bg.on('pointerdown', () => onSelect(d.id));
      bg.on('pointerover', () => bg.setScale(1.04));
      bg.on('pointerout', () => bg.setScale(1));

      this.buttons.push({ id: d.id, bg, label, sub });
      this.container.add([bg, label, sub]);
    });
  }

  updateFromStats(stats: PlayerCombatStats): void {
    const shieldBtn = this.buttons.find(b => b.id === 'wisdom-shield');
    if (shieldBtn) {
      const ok = stats.energy >= 20;
      shieldBtn.bg.setAlpha(ok ? 1 : 0.55);
      shieldBtn.sub.setText(stats.shieldHitsRemaining > 0 ? `Active (${stats.shieldHitsRemaining})` : '20 EN');
    }
    const burstBtn = this.buttons.find(b => b.id === 'mastery-burst');
    if (burstBtn) {
      const ready = stats.specialCharge >= 100;
      burstBtn.bg.setFillStyle(ready ? 0xea580c : 0x78350f, ready ? 1 : 0.72);
      burstBtn.sub.setText(ready ? 'READY! Click!' : `${stats.specialCharge}%`);
    }
  }
}
