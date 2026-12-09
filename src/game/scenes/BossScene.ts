import type { ZombieBrawlerActor } from './BrawlerTypes';
import { BaseCombatScene } from './CombatArenaBase';

export class BossScene extends BaseCombatScene {
  private bossActor!: ZombieBrawlerActor;
  private triggeredPhase2Shield = false;
  private triggeredPhase3Wave = false;

  constructor() {
    super('BossScene');
  }

  create(): void {
    const boss = this.launch.boss;
    const accent = boss?.accentColor ?? 0xfacc15;
    this.triggeredPhase2Shield = false;
    this.triggeredPhase3Wave = false;

    this.setupBrawlerWorld(accent, true);
    this.bossActor = this.spawnZombie('boss', 860, 1.0);
    this.spawnZombie('walker', 1020, 0.9);
    this.waveLabel.setText('DUNGEON MASTER · PHASE 1');

    this.kitoEntity.react(
      this,
      'warn',
      `${boss?.name ?? 'Dungeon Master'} enters the arena! Punch & Kick to break its guard!`
    );
  }

  protected onArenaUpdate(): void {
    if (!this.bossActor) return;

    if (this.bossHpFill && this.bossHpBg) {
      this.bossHpFill.displayWidth = 296 * (this.bossActor.hp / Math.max(1, this.bossActor.maxHp));
    }

    const hpPct = (this.bossActor.hp / Math.max(1, this.bossActor.maxHp)) * 100;

    if (!this.triggeredPhase2Shield && hpPct <= 68 && !this.bossActor.isDead) {
      this.triggeredPhase2Shield = true;
      this.bossActor.shieldHp = 65;
      this.bossActor.maxShieldHp = 65;
      this.waveLabel.setText('DUNGEON MASTER · PHASE 2 (SHIELDED)');
      this.cameras.main.shake(200, 0.008);
      this.openKnowledgeSurgeForBossShield(this.bossActor);
    }

    if (!this.triggeredPhase3Wave && hpPct <= 35 && !this.bossActor.isDead) {
      this.triggeredPhase3Wave = true;
      this.waveLabel.setText('FINAL RAGE PHASE! FINISH HIM!');
      this.spawnZombie('leaper', Math.max(120, this.px - 260), 1.05);
      this.spawnZombie('brute', Math.min(this.arenaW - 120, this.px + 290), 1.0);
      this.kitoEntity.react(this, 'warn', 'Minions inbound! Clear them or hit ⚡ BURST to finish the Boss!');
    }

    if (this.bossActor.isDead) {
      // Clear remaining minions dramatically and award boss victory
      for (const z of this.zombies) {
        if (!z.isDead) {
          z.isDead = true;
          z.container.destroy();
        }
      }
      this.finishBrawlerBattle(true);
    }
  }
}
