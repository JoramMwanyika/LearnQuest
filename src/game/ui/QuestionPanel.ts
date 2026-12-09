import Phaser from 'phaser';
import type { CurriculumQuestion } from '../../types';

export class QuestionPanel {
  readonly container: Phaser.GameObjects.Container;
  private cardBg: Phaser.GameObjects.Rectangle;
  private headerBadge: Phaser.GameObjects.Text;
  private intentBadge: Phaser.GameObjects.Text;
  private questionText: Phaser.GameObjects.Text;
  private feedbackText: Phaser.GameObjects.Text;
  private optionBgs: Phaser.GameObjects.Rectangle[] = [];
  private optionTexts: Phaser.GameObjects.Text[] = [];
  private panelW = 680;
  private panelH = 228;
  private locked = false;

  constructor(
    private readonly scene: Phaser.Scene,
    x: number,
    y: number,
    width: number,
    onAnswer: (optionIndex: number) => void
  ) {
    this.panelW = Math.min(760, Math.max(330, width - 32));
    this.container = scene.add.container(x, y + 40).setDepth(25).setAlpha(0);

    this.cardBg = scene.add
      .rectangle(0, 0, this.panelW, this.panelH, 0xfff8e6, 0.97)
      .setStrokeStyle(3.5, 0x9a551c, 1);

    this.headerBadge = scene.add
      .text(-this.panelW / 2 + 16, -this.panelH / 2 + 12, 'CURRICULUM CHALLENGE', {
        fontFamily: 'Fredoka, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#1d4ed8',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0, 0);

    this.intentBadge = scene.add
      .text(this.panelW / 2 - 16, -this.panelH / 2 + 12, 'KNOWLEDGE STRIKE', {
        fontFamily: 'Fredoka, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#451a03',
        backgroundColor: '#fde047',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(1, 0);

    this.questionText = scene.add
      .text(-this.panelW / 2 + 18, -this.panelH / 2 + 44, '', {
        fontFamily: 'Nunito, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#1e293b',
        wordWrap: { width: this.panelW - 36 },
      })
      .setOrigin(0, 0);

    this.feedbackText = scene.add
      .text(0, this.panelH / 2 - 14, '', {
        fontFamily: 'Nunito, sans-serif',
        fontSize: '12.5px',
        fontStyle: 'bold',
        color: '#b91c1c',
        wordWrap: { width: this.panelW - 40 },
        align: 'center',
      })
      .setOrigin(0.5, 1);

    this.container.add([this.cardBg, this.headerBadge, this.intentBadge, this.questionText, this.feedbackText]);

    const optW = this.panelW - 36;
    for (let i = 0; i < 3; i++) {
      const oy = -this.panelH / 2 + 100 + i * 36;
      const obg = scene.add
        .rectangle(0, oy, optW, 30, 0xfffef8, 1)
        .setStrokeStyle(2, 0xc79248, 1)
        .setInteractive({ useHandCursor: true });

      const otxt = scene.add
        .text(-optW / 2 + 14, oy, '', {
          fontFamily: 'Nunito, sans-serif',
          fontSize: '13.5px',
          fontStyle: 'bold',
          color: '#291708',
          wordWrap: { width: optW - 28 },
        })
        .setOrigin(0, 0.5);

      obg.on('pointerover', () => {
        if (!this.locked) obg.setFillStyle(0xfef3c7, 1);
      });
      obg.on('pointerout', () => {
        if (!this.locked) obg.setFillStyle(0xfffef8, 1);
      });
      obg.on('pointerdown', () => {
        if (this.locked) return;
        this.locked = true;
        obg.setFillStyle(0xfde68a, 1);
        onAnswer(i);
      });

      this.optionBgs.push(obg);
      this.optionTexts.push(otxt);
      this.container.add([obg, otxt]);
    }

    // Smooth entry animation
    scene.tweens.add({
      targets: this.container,
      y,
      alpha: 1,
      duration: 300,
      ease: 'Back.easeOut',
    });
  }

  setQuestion(q: CurriculumQuestion, intent: string): void {
    this.locked = false;
    this.headerBadge.setText(`${q.difficultyLabel.toUpperCase()} · ${q.topic.toUpperCase()}`);
    this.intentBadge.setText(intent.toUpperCase());
    this.questionText.setText(q.questionText);
    this.feedbackText.setText('');

    q.options.forEach((opt, i) => {
      if (this.optionBgs[i] && this.optionTexts[i]) {
        this.optionBgs[i].setVisible(true).setFillStyle(0xfffef8, 1).setStrokeStyle(2, 0xc79248, 1);
        this.optionTexts[i].setVisible(true).setText(`${String.fromCharCode(65 + i)}.  ${opt}`);
      }
    });
    for (let i = q.options.length; i < 3; i++) {
      this.optionBgs[i]?.setVisible(false);
      this.optionTexts[i]?.setVisible(false);
    }
  }

  showFeedback(correct: boolean, message: string): void {
    this.feedbackText.setColor(correct ? '#15803d' : '#b91c1c').setText(message);
    if (!correct) {
      this.scene.time.delayedCall(220, () => {
        this.locked = false;
        this.optionBgs.forEach(bg => bg.setFillStyle(0xfffef8, 1));
      });
    }
  }

  reposition(x: number, y: number): void {
    this.container.setPosition(x, y);
  }
}
