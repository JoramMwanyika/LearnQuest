import Phaser from 'phaser';
import type { AbilityId } from '../combat/AbilitySystem';
import type { CurriculumQuestion, PlayerCombatStats } from '../../types';
import { AbilityBar } from './AbilityBar';
import { ComboMeter } from './ComboMeter';
import { HealthBar } from './HealthBar';
import { QuestionPanel } from './QuestionPanel';

export class CombatHUD {
  private playerBar: HealthBar;
  private enemyBar: HealthBar;
  private playerTitle: Phaser.GameObjects.Text;
  private enemyTitle: Phaser.GameObjects.Text;
  private phaseTag: Phaser.GameObjects.Text;
  private topRightText: Phaser.GameObjects.Text;
  private retreatBtn: Phaser.GameObjects.Text;
  readonly comboMeter: ComboMeter;
  readonly abilityBar: AbilityBar;
  readonly questionPanel: QuestionPanel;

  constructor(
    scene: Phaser.Scene,
    playerName: string,
    enemyName: string,
    enemyMaxHp: number,
    enemyMaxShield: number,
    gems: number,
    stars: number,
    callbacks: {
      onAnswer: (idx: number) => void;
      onAbility: (id: AbilityId) => void;
      onRetreat: () => void;
    }
  ) {
    const { width, height } = scene.scale;

    // Top-left: Player portrait badge, level, HP
    this.playerTitle = scene.add
      .text(24, 16, `🧑🏽‍🎓 ${playerName} · Lv.1`, {
        fontFamily: 'Fredoka, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#0f3d6e',
        padding: { x: 12, y: 5 },
      })
      .setDepth(25);
    this.playerBar = new HealthBar(scene, 118, 56, 185, 14, 110, 0, 0x22c55e);
    this.playerBar.container.setDepth(25);

    // Top-center: Enemy / Boss name, HP, Phase
    this.enemyTitle = scene.add
      .text(width * 0.5, 14, enemyName, {
        fontFamily: 'Fredoka, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#fef08a',
        stroke: '#1e1b4b',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0)
      .setDepth(25);

    this.enemyBar = new HealthBar(scene, width * 0.5, 48, 230, 15, enemyMaxHp, enemyMaxShield, 0xef4444);
    this.enemyBar.container.setDepth(25);

    this.phaseTag = scene.add
      .text(width * 0.5, 68, 'ACTIVE ENCOUNTER', {
        fontFamily: 'Nunito, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#bae6fd',
        stroke: '#091529',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0)
      .setDepth(25);

    // Top-right: Gems, Stars & Retreat
    this.topRightText = scene.add
      .text(width - 115, 18, `💎 ${gems}   ⭐ ${stars}`, {
        fontFamily: 'Fredoka, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#1e3a8a',
        padding: { x: 10, y: 5 },
      })
      .setOrigin(1, 0)
      .setDepth(25);

    this.retreatBtn = scene.add
      .text(width - 20, 18, '↩ Island', {
        fontFamily: 'Fredoka, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fffbeb',
        backgroundColor: '#991b1b',
        padding: { x: 10, y: 6 },
      })
      .setOrigin(1, 0)
      .setDepth(25)
      .setInteractive({ useHandCursor: true });
    this.retreatBtn.on('pointerdown', () => callbacks.onRetreat());

    // Bottom: ComboMeter, AbilityBar, QuestionPanel
    const compact = width < 760;
    this.comboMeter = new ComboMeter(scene, compact ? width * 0.5 : Math.min(width * 0.25, 175), compact ? height - 302 : height - 266);
    this.abilityBar = new AbilityBar(scene, compact ? width * 0.5 : Math.max(width * 0.7, width - 245), compact ? height - 262 : height - 266, callbacks.onAbility);
    if (compact) {
      this.comboMeter.container.setScale(0.86);
      this.abilityBar.container.setScale(0.76);
    }
    this.questionPanel = new QuestionPanel(scene, width * 0.5, height - 126, width, callbacks.onAnswer);
  }

  updatePlayer(stats: PlayerCombatStats, playerName: string): void {
    this.playerTitle.setText(`🧑🏽‍🎓 ${playerName} · Lv.${stats.level} (EN ${stats.energy})`);
    this.playerBar.updateValues(
      stats.hp,
      stats.maxHp,
      stats.shieldHitsRemaining > 0 ? stats.shieldHitsRemaining * 20 : 0,
      stats.shieldHitsRemaining > 0 ? 60 : 0
    );
    this.comboMeter.update(stats.comboCount, stats.specialCharge);
    this.abilityBar.updateFromStats(stats);
  }

  updateEnemy(info: { hp: number; maxHp: number; shieldHp: number; maxShieldHp: number; name: string; phase?: number; totalPhases?: number }): void {
    this.enemyTitle.setText(info.name);
    this.enemyBar.updateValues(info.hp, info.maxHp, info.shieldHp, info.maxShieldHp);
    if (info.phase && info.totalPhases) {
      this.phaseTag.setText(`DUNGEON MASTER · PHASE ${info.phase}/${info.totalPhases}`);
    } else if (info.shieldHp > 0) {
      this.phaseTag.setText('SHIELDED · SOLVE APPLICATION TO CRACK BARRIER');
    } else {
      this.phaseTag.setText('KNOWLEDGE BATTLE');
    }
  }

  setQuestion(q: CurriculumQuestion, intent: string): void {
    this.questionPanel.setQuestion(q, intent);
  }

  showAnswerFeedback(correct: boolean, message: string): void {
    this.questionPanel.showFeedback(correct, message);
  }

  handleResize(width: number, height: number): void {
    const compact = width < 760;
    this.enemyTitle.setX(width * 0.5);
    this.enemyBar.container.setX(width * 0.5);
    this.phaseTag.setX(width * 0.5);
    this.topRightText.setX(width - 115);
    this.retreatBtn.setX(width - 20);
    this.comboMeter.container.setScale(compact ? 0.86 : 1);
    this.abilityBar.container.setScale(compact ? 0.76 : 1);
    this.comboMeter.container.setPosition(compact ? width * 0.5 : Math.min(width * 0.25, 175), compact ? height - 302 : height - 266);
    this.abilityBar.container.setPosition(compact ? width * 0.5 : Math.max(width * 0.7, width - 245), compact ? height - 262 : height - 266);
    this.questionPanel.reposition(width * 0.5, height - 126);
  }
}
