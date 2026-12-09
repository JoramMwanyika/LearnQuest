import { BaseCombatScene } from './CombatArenaBase';

export class CombatScene extends BaseCombatScene {
  private currentWave = 1;
  private readonly totalWaves = 3;

  constructor() {
    super('CombatScene');
  }

  create(): void {
    const enemy = this.launch.enemy;
    const accent = enemy?.accentColor ?? 0x38bdf8;
    this.setupBrawlerWorld(accent, false);
    this.spawnWave(1);
    this.kitoEntity.react(
      this,
      'encourage',
      'BRAWL TIME! Punch (J), Kick (K), Skill (L), Guard (Shift)!'
    );
  }

  private spawnWave(wave: number): void {
    this.currentWave = wave;
    this.waveLabel.setText(`WAVE ${wave} / ${this.totalWaves}`);

    if (wave === 1) {
      this.spawnZombie('walker', 660, 0.9);
      this.spawnZombie('walker', 820, 0.95);
      this.spawnZombie('leaper', 140, 0.9);
    } else if (wave === 2) {
      this.spawnZombie('walker', 620, 1.0);
      this.spawnZombie('leaper', 960, 1.05);
      this.spawnZombie('spitter', 1080, 1.0);
      this.spawnZombie('brute', 120, 1.0);
    } else {
      this.spawnZombie('brute', 780, 1.15);
      this.spawnZombie('leaper', 140, 1.1);
      this.spawnZombie('leaper', 1080, 1.1);
      this.spawnZombie('spitter', 1200, 1.05);
    }
  }

  protected onArenaUpdate(): void {
    const alive = this.zombies.filter(z => !z.isDead).length;
    if (alive === 0) {
      if (this.currentWave < this.totalWaves) {
        this.spawnWave(this.currentWave + 1);
        this.kitoEntity.react(this, 'celebrate', `WAVE ${this.currentWave}! Keep up the combo!`);
      } else {
        this.finishBrawlerBattle(true);
      }
    }
  }
}
