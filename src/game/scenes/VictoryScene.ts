import Phaser from 'phaser';
import type { BattleLaunchPayload } from '../combat/CombatEventBus';
import type { RewardGrantOutput } from '../combat/RewardSystem';
import type { WorldMapData } from '../scenes';

export interface VictorySceneData {
  world: WorldMapData;
  launch: BattleLaunchPayload;
  result: RewardGrantOutput;
  defeatedEnemyIds: string[];
}

export class VictoryScene extends Phaser.Scene {
  private payload!: VictorySceneData;

  constructor() {
    super('VictoryScene');
  }

  init(data: VictorySceneData): void {
    this.payload = data;
  }

  create(): void {
    const { width, height } = this.scale;
    const { summary } = this.payload.result;

    const bg = this.add.graphics();
    bg.fillGradientStyle(
      summary.victory ? 0x0f4c81 : 0x3b1d5e,
      summary.victory ? 0x0f4c81 : 0x3b1d5e,
      0x132a4a,
      0x132a4a,
      1
    ).fillRect(0, 0, width, height);

    if (summary.victory) {
      for (let i = 0; i < 18; i++) {
        const star = this.add.image((width / 18) * i + 25, 45 + (i % 3) * 45, 'sparkle')
          .setScale(0.75)
          .setAlpha(0.8);
        this.tweens.add({
          targets: star,
          y: star.y + 80,
          angle: 180,
          alpha: 0.1,
          duration: 1800 + i * 90,
          repeat: -1,
        });
      }
    }

    const title = this.add
      .text(
        width * 0.5,
        height * 0.24,
        summary.victory
          ? summary.isBoss
            ? `🏆 DUNGEON MASTER DEFEATED!`
            : `⚔️ ENEMY DEFEATED!`
          : `🛡️ GOOD EFFORT, EXPLORER!`,
        {
          fontFamily: 'Fredoka, sans-serif',
          fontSize: '30px',
          fontStyle: 'bold',
          color: summary.victory ? '#fde047' : '#bae6fd',
          stroke: '#091529',
          strokeThickness: 6,
          align: 'center',
        }
      )
      .setOrigin(0.5);

    const kito = this.add.image(width * 0.5, height * 0.44, 'kito-sprite').setScale(1.2);
    this.tweens.add({ targets: kito, y: kito.y - 12, duration: 900, yoyo: true, repeat: -1 });

    const lines = [
      `Opponent: ${summary.enemyName}`,
      `Rewards: +${summary.xpEarned} XP   +${summary.gemsEarned} Gems   +${summary.starsEarned} Stars`,
      `Knowledge Mastery: ${summary.newMasteryScore}%`,
      summary.newWeaponUnlocked ? `Unlocked Weapon: ${summary.newWeaponUnlocked}` : '',
      summary.newRelicUnlocked ? `Unlocked Relic: ${summary.newRelicUnlocked}` : '',
      summary.nextIslandUnlocked ? `Unlocked Island: ${summary.nextIslandUnlocked}` : '',
    ].filter(Boolean);

    this.add
      .text(width * 0.5, height * 0.65, lines.join('\n'), {
        fontFamily: 'Nunito, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#ffffff',
        align: 'center',
        lineSpacing: 7,
      })
      .setOrigin(0.5);

    const contBtn = this.add
      .text(width * 0.5, height * 0.85, 'Continue Adventure ▶', {
        fontFamily: 'Fredoka, sans-serif',
        fontSize: '19px',
        fontStyle: 'bold',
        color: '#3c1802',
        backgroundColor: '#fbbf24',
        padding: { x: 24, y: 12 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    contBtn.on('pointerdown', () => {
      this.payload.world.onBattleStateChange?.(false);
      this.scene.start('IslandExploreScene', {
        world: this.payload.world,
        island: this.payload.launch.island,
        islandIndex: this.payload.launch.islandIndex,
        defeatedEnemyIds: this.payload.defeatedEnemyIds,
      });
    });

    this.tweens.add({ targets: title, scale: 1.04, duration: 1100, yoyo: true, repeat: -1 });
  }
}
