import Phaser from 'phaser';
import type { BattleLaunchPayload } from '../combat/CombatEventBus';
import { computeLevelFromXp } from '../combat/PlayerCombat';
import { QuestionCombatBridge } from '../combat/QuestionCombatBridge';
import { processBattleRewards, type RewardGrantOutput } from '../combat/RewardSystem';
import { RELIC_REGISTRY, computeWeaponDamage, getShieldById, getWeaponById } from '../combat/WeaponSystem';
import { KitoEntity } from '../entities/Kito';
import { drawStickHero, drawStickZombie, type StickPose } from '../entities/StickFighter';
import type { WorldMapData } from '../scenes';
import { spawnDamageText } from '../ui/DamageText';
import type { ArenaProjectile, PickupOrb, ZombieArchetype, ZombieBrawlerActor } from './BrawlerTypes';
import type { BattleQuestionAttempt, CurriculumQuestion } from '../../types';

export interface ActiveBattleSceneData {
  world: WorldMapData;
  launch: BattleLaunchPayload;
  defeatedEnemyIds?: string[];
}

export abstract class BaseCombatScene extends Phaser.Scene {
  protected world!: WorldMapData;
  protected launch!: BattleLaunchPayload;
  protected defeatedEnemyIds: string[] = [];

  // World & Camera
  protected readonly arenaW = 1850;
  protected groundY = 470;

  // Player Brawler Runtime
  protected playerContainer!: Phaser.GameObjects.Container;
  protected playerG!: Phaser.GameObjects.Graphics;
  protected playerShieldArc!: Phaser.GameObjects.Arc;
  protected kitoEntity!: KitoEntity;
  protected px = 320;
  protected py = 470;
  protected pvx = 0;
  protected pvy = 0;
  protected pFacing: 1 | -1 = 1;
  protected pOnGround = true;
  protected pWalkPhase = 0;
  protected pPose: StickPose = 'idle';
  protected pPoseTimer = 0;
  protected pPunchStep = 0;
  protected pAttackCooldown = 0;
  protected pInvulnTimer = 0;

  // Stats
  protected hp = 120;
  protected maxHp = 120;
  protected energy = 80;
  protected maxEnergy = 100;
  protected shieldHits = 0;
  protected shieldReduction = 55;
  protected combo = 0;
  protected maxCombo = 0;
  protected comboDecayTimer = 0;
  protected rage = 0; // 0..100
  protected totalDamageDealt = 0;
  protected battleGemsEarned = 0;
  protected enemyKOs = 0;

  // Enemies, Pickups, Projectiles
  protected zombies: ZombieBrawlerActor[] = [];
  protected orbs: PickupOrb[] = [];
  protected projectiles: ArenaProjectile[] = [];
  protected bridge!: QuestionCombatBridge;
  protected knowledgeAttempts: BattleQuestionAttempt[] = [];
  protected battleEnded = false;

  // HUD
  protected hudContainer!: Phaser.GameObjects.Container;
  protected hpFill!: Phaser.GameObjects.Rectangle;
  protected enFill!: Phaser.GameObjects.Rectangle;
  protected rageFill!: Phaser.GameObjects.Rectangle;
  protected hpLabel!: Phaser.GameObjects.Text;
  protected waveLabel!: Phaser.GameObjects.Text;
  protected comboBanner!: Phaser.GameObjects.Text;
  protected bossHpBg?: Phaser.GameObjects.Rectangle;
  protected bossHpFill?: Phaser.GameObjects.Rectangle;
  protected bossNameLabel?: Phaser.GameObjects.Text;

  // Quick Knowledge Surge Overlay (Boss Barrier Shatter / Kito Second Wind)
  protected surgeOverlay?: Phaser.GameObjects.Container;
  protected activeSurgeQuestion?: CurriculumQuestion;
  protected surgeCallback?: (correct: boolean) => void;

  // Controls
  protected keys?: {
    LEFT: Phaser.Input.Keyboard.Key;
    RIGHT: Phaser.Input.Keyboard.Key;
    UP: Phaser.Input.Keyboard.Key;
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
    SPACE: Phaser.Input.Keyboard.Key;
    J: Phaser.Input.Keyboard.Key;
    K: Phaser.Input.Keyboard.Key;
    L: Phaser.Input.Keyboard.Key;
    U: Phaser.Input.Keyboard.Key;
    SHIFT: Phaser.Input.Keyboard.Key;
  };
  protected touchDir = { left: false, right: false };

  init(data: ActiveBattleSceneData): void {
    this.world = data.world;
    this.launch = data.launch;
    this.defeatedEnemyIds = [...(data.defeatedEnemyIds ?? [])];
    this.zombies = [];
    this.orbs = [];
    this.projectiles = [];
    this.knowledgeAttempts = [];
    this.battleEnded = false;
    this.combo = 0;
    this.maxCombo = 0;
    this.rage = 0;
    this.totalDamageDealt = 0;
    this.battleGemsEarned = 0;
    this.enemyKOs = 0;
    this.pPose = 'idle';
    this.pPoseTimer = 0;
    this.pPunchStep = 0;
    this.pAttackCooldown = 0;
    this.pInvulnTimer = 0;
    this.touchDir = { left: false, right: false };
    this.surgeCallback = undefined;
  }

  protected setupBrawlerWorld(accentColor: number, isBossArena: boolean): void {
    const { width, height } = this.scale;
    this.groundY = Math.round(height * 0.72);
    this.cameras.main.setBounds(0, 0, this.arenaW, height);

    const inv = this.world.inventory;
    const level = computeLevelFromXp(this.world.xp);
    const shield = getShieldById(inv.equippedShieldId);
    const relicDef = RELIC_REGISTRY.filter(r => inv.ownedRelicIds.includes(r.id)).reduce(
      (sum, r) => sum + r.bonusDefense,
      0
    );
    this.maxHp = 120 + (level - 1) * 14 + relicDef * 2;
    this.hp = this.maxHp;
    this.energy = 80;
    this.shieldReduction = Math.min(85, shield.reductionPct + (inv.shieldLevel - 1) * 5);

    this.bridge = new QuestionCombatBridge(
      this.launch.subjectId,
      this.launch.island.id,
      this.launch.grade,
      this.launch.language
    );

    this.paintBrawlerArena(height, accentColor, isBossArena);

    // Spawn Hero
    this.px = 340;
    this.py = this.groundY;
    this.playerContainer = this.add.container(this.px, this.py).setDepth(14);
    this.playerG = this.add.graphics();
    this.playerShieldArc = this.add
      .circle(0, -36, 44, 0x38bdf8, 0)
      .setStrokeStyle(3.5, 0x7dd3fc, 0);
    this.playerContainer.add([this.playerG, this.playerShieldArc]);

    this.kitoEntity = new KitoEntity(this, this.px - 75, this.py - 125);
    this.cameras.main.startFollow(this.playerContainer, true, 0.12, 0.08);
    this.cameras.main.setFollowOffset(0, 70);

    this.buildBrawlerHUD(width, height);
    this.bindInputControls();

    this.world.onBattleStateChange?.(
      true,
      this.launch.boss ? this.launch.boss.name : this.launch.enemy?.name ?? 'Zombie Horde',
      this.launch.isBoss
    );
  }

  private paintBrawlerArena(height: number, accentColor: number, isBossArena: boolean): void {
    const sky = this.add.graphics().setDepth(0).setScrollFactor(0);
    sky.fillGradientStyle(
      isBossArena ? 0x1e1b4b : 0x0f4c81,
      isBossArena ? 0x1e1b4b : 0x0f4c81,
      isBossArena ? 0x581c87 : 0x38bdf8,
      isBossArena ? 0x581c87 : 0x38bdf8,
      1
    ).fillRect(0, 0, this.arenaW, height);

    // Far skyline / ruined citadel silhouettes
    const far = this.add.graphics().setDepth(1).setScrollFactor(0.28);
    far.fillStyle(isBossArena ? 0x31105c : 0x135d7a, 0.72);
    for (let x = 40; x < this.arenaW; x += 240) {
      const h = 110 + ((x * 37) % 130);
      far.fillRoundedRect(x, this.groundY - h, 145, h, 10);
      far.fillStyle(0xfef08a, 0.35).fillRect(x + 26, this.groundY - h + 24, 18, 22);
      far.fillRect(x + 88, this.groundY - h + 24, 18, 22);
      far.fillStyle(isBossArena ? 0x31105c : 0x135d7a, 0.72);
    }

    // Battle street / bridge floor
    const ground = this.add.graphics().setDepth(3);
    ground.fillStyle(0x1e293b, 1).fillRect(0, this.groundY, this.arenaW, height - this.groundY + 80);
    ground.fillStyle(isBossArena ? 0x6b21a8 : 0x334155, 1).fillRect(0, this.groundY - 8, this.arenaW, 20);
    ground.lineStyle(4, accentColor, 0.9).lineBetween(0, this.groundY - 8, this.arenaW, this.groundY - 8);

    // Crates, lampposts, warning stripes
    for (let px = 140; px < this.arenaW - 100; px += 310) {
      ground.fillStyle(0x78350f, 1).fillRoundedRect(px, this.groundY - 46, 48, 42, 4);
      ground.lineStyle(2, 0xd97706, 0.9).strokeRoundedRect(px, this.groundY - 46, 48, 42, 4);
      ground.fillStyle(0x475569, 1).fillRect(px + 120, this.groundY - 140, 8, 134);
      ground.fillStyle(0xfde047, 0.85).fillCircle(px + 124, this.groundY - 145, 11);
    }
  }

  private buildBrawlerHUD(width: number, height: number): void {
    this.hudContainer = this.add.container(0, 0).setDepth(40).setScrollFactor(0);

    // Top-left Player Bars (HP, Energy, Rage)
    const card = this.add.rectangle(148, 52, 268, 76, 0x0f172a, 0.86)
      .setStrokeStyle(2.5, 0xfacc15, 0.95);
    const title = this.add.text(24, 20, `🥋 ALEX  ·  Lv.${computeLevelFromXp(this.world.xp)}`, {
      fontFamily: 'Fredoka, sans-serif',
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#fef08a',
    });

    const hpBg = this.add.rectangle(160, 48, 185, 13, 0x1e293b, 1).setStrokeStyle(1.5, 0x475569);
    this.hpFill = this.add.rectangle(68, 48, 185, 11, 0x22c55e, 1).setOrigin(0, 0.5);
    this.hpLabel = this.add.text(26, 41, 'HP', {
      fontFamily: 'Fredoka, sans-serif',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#86efac',
    });

    const enBg = this.add.rectangle(160, 65, 185, 8, 0x1e293b, 1);
    this.enFill = this.add.rectangle(68, 65, 148, 6, 0x38bdf8, 1).setOrigin(0, 0.5);

    const rageBg = this.add.rectangle(160, 77, 185, 8, 0x1e293b, 1);
    this.rageFill = this.add.rectangle(68, 77, 0, 6, 0xf97316, 1).setOrigin(0, 0.5);
    const rageTxt = this.add.text(26, 70, 'RAGE', {
      fontFamily: 'Fredoka, sans-serif',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#fdba74',
    });

    // Top-center Wave / Boss Bar
    this.waveLabel = this.add.text(width * 0.5, 18, 'WAVE 1', {
      fontFamily: 'Fredoka, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#ffffff',
      backgroundColor: '#7c2d12',
      padding: { x: 14, y: 6 },
    }).setOrigin(0.5, 0);

    // Top-right Combo + Retreat
    this.comboBanner = this.add.text(width - 120, 22, 'COMBO x0', {
      fontFamily: 'Fredoka, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#fde047',
      stroke: '#1e1b4b',
      strokeThickness: 4,
    }).setOrigin(1, 0);

    const exitBtn = this.add.text(width - 18, 20, '↩ Exit', {
      fontFamily: 'Fredoka, sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#fff',
      backgroundColor: '#991b1b',
      padding: { x: 10, y: 6 },
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
    exitBtn.on('pointerdown', () => this.retreatToIsland());

    this.hudContainer.add([
      card, title, hpBg, this.hpFill, this.hpLabel, enBg, this.enFill, rageBg, this.rageFill, rageTxt,
      this.waveLabel, this.comboBanner, exitBtn,
    ]);

    if (this.launch.isBoss && this.launch.boss) {
      this.bossNameLabel = this.add.text(width * 0.5, 56, `👑 ${this.launch.boss.name.toUpperCase()}`, {
        fontFamily: 'Fredoka, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fef08a',
        stroke: '#1e1b4b',
        strokeThickness: 4,
      }).setOrigin(0.5, 0);
      this.bossHpBg = this.add.rectangle(width * 0.5, 84, 300, 14, 0x0f172a, 0.9)
        .setStrokeStyle(2, 0xfacc15, 1);
      this.bossHpFill = this.add.rectangle(width * 0.5 - 148, 84, 296, 10, 0xef4444, 1)
        .setOrigin(0, 0.5);
      this.hudContainer.add([this.bossNameLabel, this.bossHpBg, this.bossHpFill]);
    }

    // Bottom Touch Arcade Controls (Anger of Stick 5 layout: Left/Right + Jump on left; Punch/Kick/Skill/Guard/Burst on right)
    const btnY = height - 56;
    const makePadBtn = (
      x: number,
      y: number,
      r: number,
      label: string,
      sub: string,
      color: number,
      onDown: () => void,
      onUp?: () => void
    ) => {
      const c = this.add.circle(x, y, r, color, 0.88)
        .setStrokeStyle(3, 0xfef08a, 0.95)
        .setInteractive({ useHandCursor: true });
      const t1 = this.add.text(x, y - (sub ? 6 : 0), label, {
        fontFamily: 'Fredoka, sans-serif',
        fontSize: r >= 34 ? '20px' : '15px',
        fontStyle: 'bold',
        color: '#ffffff',
      }).setOrigin(0.5);
      const t2 = sub
        ? this.add.text(x, y + 14, sub, {
            fontFamily: 'Nunito, sans-serif',
            fontSize: '9.5px',
            fontStyle: 'bold',
            color: '#fef3c7',
          }).setOrigin(0.5)
        : null;
      c.on('pointerdown', () => {
        c.setScale(0.92);
        onDown();
      });
      c.on('pointerup', () => {
        c.setScale(1);
        onUp?.();
      });
      c.on('pointerout', () => {
        c.setScale(1);
        onUp?.();
      });
      this.hudContainer.add(t2 ? [c, t1, t2] : [c, t1]);
    };

    // Left Movement D-Pad
    makePadBtn(58, btnY, 32, '◀', 'A', 0x1e3a8a, () => { this.touchDir.left = true; }, () => { this.touchDir.left = false; });
    makePadBtn(134, btnY, 32, '▶', 'D', 0x1e3a8a, () => { this.touchDir.right = true; }, () => { this.touchDir.right = false; });
    makePadBtn(96, btnY - 62, 28, '⬆', 'JUMP', 0x0369a1, () => this.performJump());

    // Right Anger-of-Stick Action Cluster
    const rx = width - 58;
    makePadBtn(rx, btnY, 35, '👊', 'PUNCH (J)', 0xdc2626, () => this.performPunch());
    makePadBtn(rx - 82, btnY + 4, 32, '🦶', 'KICK (K)', 0xea580c, () => this.performKick());
    makePadBtn(rx - 156, btnY + 8, 29, '⚔️', 'SKILL (L)', 0x7c3aed, () => this.performWeaponSkill());
    makePadBtn(rx - 40, btnY - 68, 27, '🛡️', 'GUARD', 0x0284c7, () => this.performShieldDash());
    makePadBtn(rx - 116, btnY - 64, 27, '⚡', 'BURST (U)', 0xb45309, () => this.performRageBurst());
  }

  private bindInputControls(): void {
    if (!this.input.keyboard) return;
    this.keys = {
      LEFT: this.input.keyboard.addKey('LEFT'),
      RIGHT: this.input.keyboard.addKey('RIGHT'),
      UP: this.input.keyboard.addKey('UP'),
      W: this.input.keyboard.addKey('W'),
      A: this.input.keyboard.addKey('A'),
      D: this.input.keyboard.addKey('D'),
      SPACE: this.input.keyboard.addKey('SPACE'),
      J: this.input.keyboard.addKey('J'),
      K: this.input.keyboard.addKey('K'),
      L: this.input.keyboard.addKey('L'),
      U: this.input.keyboard.addKey('U'),
      SHIFT: this.input.keyboard.addKey('SHIFT'),
    };
  }

  protected spawnZombie(archetype: ZombieArchetype, x: number, scaleMult = 1): ZombieBrawlerActor {
    const idx = this.launch.islandIndex;
    const hpBase =
      archetype === 'boss'
        ? Math.round((280 + idx * 55) * scaleMult)
        : archetype === 'brute'
          ? Math.round((95 + idx * 18) * scaleMult)
          : archetype === 'leaper'
            ? Math.round((56 + idx * 10) * scaleMult)
            : archetype === 'spitter'
              ? Math.round((52 + idx * 10) * scaleMult)
              : Math.round((62 + idx * 12) * scaleMult);

    const shieldHp = archetype === 'brute' ? 30 + idx * 8 : 0;
    const accentColor =
      archetype === 'boss'
        ? this.launch.boss?.accentColor ?? 0xfacc15
        : this.launch.enemy?.accentColor ?? 0x22c55e;

    const container = this.add.container(x, this.groundY).setDepth(13);
    const bodyG = this.add.graphics();
    const barW = archetype === 'boss' ? 88 : 54;
    const hpBarBg = this.add.rectangle(0, archetype === 'boss' ? -136 : -94, barW, 8, 0x0f172a, 0.9);
    const hpBarFill = this.add.rectangle(-barW / 2, archetype === 'boss' ? -136 : -94, barW, 6, 0xef4444, 1).setOrigin(0, 0.5);
    const shieldRing = this.add.circle(0, -48, archetype === 'boss' ? 68 : 42, 0x38bdf8, 0)
      .setStrokeStyle(3, 0x7dd3fc, 0);
    const telegraph = this.add.text(0, archetype === 'boss' ? -160 : -114, '!', {
      fontFamily: 'Fredoka, sans-serif',
      fontSize: '20px',
      fontStyle: 'bold',
      color: '#fde047',
      backgroundColor: '#b91c1c',
      padding: { x: 6, y: 1 },
    }).setOrigin(0.5).setVisible(false);

    container.add([shieldRing, bodyG, hpBarBg, hpBarFill, telegraph]);

    const actor: ZombieBrawlerActor = {
      id: `${archetype}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      archetype,
      name:
        archetype === 'boss'
          ? this.launch.boss?.name ?? 'Dungeon Master'
          : archetype === 'brute'
            ? 'Armored Mutant'
            : archetype === 'leaper'
              ? 'Leaping Zombie'
              : archetype === 'spitter'
                ? 'Spark Spitter'
                : this.launch.enemy?.name ?? 'Circuit Zombie',
      container,
      bodyG,
      hpBarBg,
      hpBarFill,
      shieldRing,
      telegraph,
      x,
      y: this.groundY,
      vx: 0,
      vy: 0,
      hp: hpBase,
      maxHp: hpBase,
      shieldHp,
      maxShieldHp: shieldHp,
      facing: x > this.px ? -1 : 1,
      walkPhase: Math.random() * 6,
      hurtTimer: 0,
      attackCooldown: 0.9,
      windupTimer: 0,
      isWindingUp: false,
      isDead: false,
      rewardGems: archetype === 'boss' ? 35 : archetype === 'brute' ? 6 : 3,
      accentColor,
      attackDamage: archetype === 'boss' ? 18 + idx * 3 : archetype === 'brute' ? 14 : 10,
      speed: archetype === 'leaper' ? 175 : archetype === 'boss' ? 128 : archetype === 'brute' ? 88 : 112,
    };

    this.zombies.push(actor);
    return actor;
  }

  protected performJump(): void {
    if (this.battleEnded || !this.pOnGround) return;
    this.pvy = -610;
    this.pOnGround = false;
    this.pPose = 'jump';
    this.pPoseTimer = 0.25;
  }

  protected performPunch(): void {
    if (this.battleEnded || this.pAttackCooldown > 0) return;
    if (!this.pOnGround) {
      this.performKick();
      return;
    }
    this.pPunchStep = (this.pPunchStep % 3) + 1;
    this.pPose = this.pPunchStep === 1 ? 'punch1' : this.pPunchStep === 2 ? 'punch2' : 'punch3';
    this.pPoseTimer = 0.22;
    this.pAttackCooldown = 0.2;
    this.pvx = this.pFacing * 95;

    const w = getWeaponById(this.world.inventory.equippedWeaponId);
    const wLv = this.world.inventory.weaponLevels[w.id] ?? 1;
    const base = Math.round(computeWeaponDamage(w, wLv, false) * (this.pPunchStep === 3 ? 1.15 : 0.72));
    this.meleeHitTest(96, base, this.pPunchStep === 3 ? 190 : 90, this.pPunchStep === 3 ? -320 : -90, this.pPunchStep === 3);
  }

  protected performKick(): void {
    if (this.battleEnded || this.pAttackCooldown > 0) return;
    this.pPose = this.pOnGround ? 'kick' : 'airkick';
    this.pPoseTimer = 0.28;
    this.pAttackCooldown = 0.32;
    this.pvx = this.pFacing * 230;

    const w = getWeaponById(this.world.inventory.equippedWeaponId);
    const wLv = this.world.inventory.weaponLevels[w.id] ?? 1;
    const base = Math.round(computeWeaponDamage(w, wLv, false) * 1.18);
    this.meleeHitTest(118, base, 360, -280, true);
  }

  protected performWeaponSkill(): void {
    if (this.battleEnded || this.pAttackCooldown > 0) return;
    if (this.energy < 15) {
      spawnDamageText(this, this.px, this.py - 88, 'LOW ENERGY!', { isBlocked: true });
      return;
    }
    this.energy -= 15;
    this.pPose = 'weapon';
    this.pPoseTimer = 0.34;
    this.pAttackCooldown = 0.38;

    const w = getWeaponById(this.world.inventory.equippedWeaponId);
    const wLv = this.world.inventory.weaponLevels[w.id] ?? 1;
    const dmg = Math.round(computeWeaponDamage(w, wLv, true) * 0.95);
    const col = Phaser.Display.Color.HexStringToColor(w.accentHex).color;

    if (w.kind === 'bow' || w.kind === 'staff') {
      const count = w.kind === 'bow' ? 3 : 1;
      for (let i = 0; i < count; i++) {
        const orb = this.add.circle(this.px + 28 * this.pFacing, this.py - 46 + (i - 1) * 10, w.kind === 'staff' ? 14 : 8, col, 0.95)
          .setStrokeStyle(2, 0xffffff)
          .setDepth(16);
        this.projectiles.push({
          x: orb.x,
          y: orb.y,
          vx: this.pFacing * 680,
          vy: (i - (count - 1) / 2) * 38,
          fromPlayer: true,
          damage: w.kind === 'staff' ? dmg : Math.round(dmg * 0.65),
          pierce: w.kind === 'staff',
          hitIds: new Set(),
          visual: orb,
          lifeMs: 1400,
        });
      }
    } else {
      // Sword Dash Cleave / Hammer Seismic Shockwave!
      this.pvx = this.pFacing * 460;
      const slash = this.add.ellipse(this.px + 65 * this.pFacing, this.py - 36, 130, 56, col, 0.45)
        .setStrokeStyle(4, 0xffffff, 0.9)
        .setDepth(16);
      this.tweens.add({ targets: slash, scaleX: 1.5, alpha: 0, duration: 240, onComplete: () => slash.destroy() });
      this.meleeHitTest(165, dmg, 410, -340, true);
    }
  }

  protected performShieldDash(): void {
    if (this.battleEnded || this.energy < 15) return;
    this.energy -= 15;
    this.shieldHits = Math.max(this.shieldHits, 2);
    this.pInvulnTimer = 0.55;
    this.pvx = this.pFacing * 420;
    spawnDamageText(this, this.px, this.py - 90, 'WISDOM SHIELD!', { isBlocked: true });
  }

  protected performRageBurst(): void {
    if (this.battleEnded) return;
    if (this.rage < 100) {
      spawnDamageText(this, this.px, this.py - 90, `RAGE ${Math.round(this.rage)}%`, { isBlocked: true });
      return;
    }
    this.rage = 0;
    this.pPose = 'weapon';
    this.pPoseTimer = 0.45;
    this.pInvulnTimer = 0.8;
    this.cameras.main.flash(260, 255, 240, 140);
    this.cameras.main.shake(260, 0.012);

    const blast = this.add.circle(this.px, this.py - 40, 60, 0xfacc15, 0.45)
      .setStrokeStyle(5, 0xffffff)
      .setDepth(18);
    this.tweens.add({ targets: blast, scale: 5.2, alpha: 0, duration: 420, onComplete: () => blast.destroy() });

    const w = getWeaponById(this.world.inventory.equippedWeaponId);
    const wLv = this.world.inventory.weaponLevels[w.id] ?? 1;
    const burstDmg = Math.round(computeWeaponDamage(w, wLv, true) * 1.65);

    for (const z of this.zombies) {
      if (z.isDead) continue;
      if (Math.abs(z.x - this.px) < 420) {
        this.damageZombie(z, burstDmg, (z.x >= this.px ? 1 : -1) * 440, -400, true);
      }
    }
    this.kitoEntity.react(this, 'celebrate', 'HYPER KNOWLEDGE BURST! UNSTOPPABLE!');
  }

  private meleeHitTest(range: number, damage: number, knockX: number, knockY: number, isCrit: boolean): void {
    let landed = false;
    for (const z of this.zombies) {
      if (z.isDead) continue;
      const dx = (z.x - this.px) * this.pFacing;
      const dy = Math.abs(z.y - this.py);
      if (dx >= -28 && dx <= range && dy < 92) {
        this.damageZombie(z, damage, this.pFacing * knockX, knockY, isCrit);
        landed = true;
      }
    }
    if (landed) {
      this.cameras.main.shake(isCrit ? 110 : 55, isCrit ? 0.006 : 0.003);
    }
  }

  protected damageZombie(
    z: ZombieBrawlerActor,
    rawDmg: number,
    knockVx: number,
    knockVy: number,
    isCrit: boolean
  ): void {
    if (z.isDead) return;

    // Boss invulnerable phase shield check!
    if (z.shieldHp > 0 && z.archetype === 'boss') {
      const chip = Math.min(z.shieldHp, Math.round(rawDmg * 0.25));
      z.shieldHp = Math.max(0, z.shieldHp - chip);
      spawnDamageText(this, z.x, z.y - 105, `SHIELDED (-${chip})`, { isBlocked: true });
      this.openKnowledgeSurgeForBossShield(z);
      return;
    }

    const comboMult = 1 + Math.min(0.6, this.combo * 0.04);
    const dmg = Math.max(5, Math.round(rawDmg * comboMult));
    let hpDmg = dmg;
    if (z.shieldHp > 0) {
      const absorb = Math.min(z.shieldHp, dmg);
      z.shieldHp -= absorb;
      hpDmg = Math.max(1, Math.round((dmg - absorb) * 0.7));
    }

    z.hp = Math.max(0, z.hp - hpDmg);
    z.hurtTimer = 0.16;
    z.isWindingUp = false;
    z.telegraph?.setVisible(false);
    z.vx = z.archetype === 'boss' ? knockVx * 0.32 : knockVx;
    z.vy = z.archetype === 'boss' ? Math.max(-140, knockVy * 0.35) : knockVy;

    this.totalDamageDealt += dmg;
    this.combo += 1;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.comboDecayTimer = 2.6;
    this.rage = Math.min(100, this.rage + (isCrit ? 14 : 9));
    this.energy = Math.min(this.maxEnergy, this.energy + 4);

    spawnDamageText(this, z.x, z.y - 84, isCrit ? `CRIT -${dmg}!` : `-${dmg}`, { isCritical: isCrit });

    if (z.hp <= 0) {
      z.isDead = true;
      this.enemyKOs += 1;
      this.battleGemsEarned += z.rewardGems;
      this.spawnPickup(z.x, z.y - 24, Math.random() < 0.45 ? 'hp' : 'gem', z.rewardGems);
      this.tweens.add({
        targets: z.container,
        alpha: 0,
        scale: 0.3,
        angle: z.facing * -60,
        duration: 320,
        onComplete: () => z.container.destroy(),
      });
    }
  }

  protected openKnowledgeSurgeForBossShield(bossActor: ZombieBrawlerActor): void {
    if (this.surgeOverlay || this.battleEnded) return;
    const q = this.bridge.nextQuestion(bossActor.hp < bossActor.maxHp * 0.4 ? 3 : 2, 'boss');
    this.showSurgePrompt(
      q,
      'Answer to SHATTER Boss Shield & Fill 100% RAGE!',
      correct => {
        if (correct) {
          bossActor.shieldHp = 0;
          this.rage = 100;
          this.hp = Math.min(this.maxHp, this.hp + 25);
          spawnDamageText(this, bossActor.x, bossActor.y - 115, 'SHIELD SHATTERED!', { isCritical: true });
          this.kitoEntity.react(this, 'celebrate', 'Barrier broken! Unleash ⚡ BURST (U) now!');
        } else {
          this.kitoEntity.react(this, 'hint', q.hint);
        }
      }
    );
  }

  protected showSurgePrompt(q: CurriculumQuestion, headline: string, cb: (correct: boolean) => void): void {
    const { width } = this.scale;
    this.activeSurgeQuestion = q;
    this.surgeCallback = cb;

    const c = this.add.container(width * 0.5, 168).setDepth(50).setScrollFactor(0);
    const bg = this.add.rectangle(0, 0, Math.min(540, width - 32), 146, 0xfff8e6, 0.96)
      .setStrokeStyle(3.5, 0xf59e0b);
    const title = this.add.text(0, -56, `⚡ ${headline}`, {
      fontFamily: 'Fredoka, sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#b45309',
    }).setOrigin(0.5);
    const qtxt = this.add.text(0, -34, q.questionText, {
      fontFamily: 'Nunito, sans-serif',
      fontSize: '12.5px',
      fontStyle: 'bold',
      color: '#1e293b',
      wordWrap: { width: Math.min(500, width - 64) },
      align: 'center',
    }).setOrigin(0.5, 0);

    c.add([bg, title, qtxt]);
    const bw = Math.min(500, width - 56);
    q.options.forEach((opt, i) => {
      const ob = this.add.rectangle(0, 14 + i * 24, bw, 20, 0xffffff, 1)
        .setStrokeStyle(1.5, 0xc79248)
        .setInteractive({ useHandCursor: true });
      const ot = this.add.text(-bw / 2 + 10, 14 + i * 24, `${String.fromCharCode(65 + i)}. ${opt}`, {
        fontFamily: 'Nunito, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#291708',
      }).setOrigin(0, 0.5);
      ob.on('pointerdown', () => {
        const res = this.bridge.submitAnswer(i);
        if (res.attemptRecord) this.knowledgeAttempts.push(res.attemptRecord);
        const fn = this.surgeCallback;
        this.surgeOverlay?.destroy();
        this.surgeOverlay = undefined;
        this.surgeCallback = undefined;
        fn?.(res.correct);
      });
      c.add([ob, ot]);
    });

    this.surgeOverlay = c;
  }

  private spawnPickup(x: number, y: number, kind: PickupOrb['kind'], amount: number): void {
    const col = kind === 'hp' ? 0x4ade80 : 0xc084fc;
    const sprite = this.add.circle(x, y, 10, col, 0.95).setStrokeStyle(2, 0xffffff).setDepth(12);
    const label = this.add.text(x, y - 16, kind === 'hp' ? '+HP' : `+${amount}💎`, {
      fontFamily: 'Fredoka, sans-serif',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5).setDepth(12);
    this.orbs.push({ sprite, label, x, y, vy: -220, kind, amount, collected: false });
  }

  protected damagePlayer(rawDmg: number): void {
    if (this.pInvulnTimer > 0 || this.battleEnded) return;
    if (this.shieldHits > 0) {
      this.shieldHits -= 1;
      const reduced = Math.max(2, Math.round(rawDmg * (1 - this.shieldReduction / 100)));
      this.hp = Math.max(0, this.hp - reduced);
      this.pInvulnTimer = 0.45;
      spawnDamageText(this, this.px, this.py - 84, `BLOCKED (-${reduced})`, { isBlocked: true });
    } else {
      this.hp = Math.max(0, this.hp - rawDmg);
      this.pInvulnTimer = 0.55;
      this.pPose = 'hurt';
      this.pPoseTimer = 0.2;
      this.combo = 0;
      spawnDamageText(this, this.px, this.py - 84, `-${rawDmg}`);
      this.cameras.main.shake(120, 0.007);
    }

    if (this.hp <= 0) {
      this.finishBrawlerBattle(false);
    }
  }

  update(_time: number, delta: number): void {
    if (this.battleEnded) return;
    const dt = Math.min(0.05, delta / 1000);

    // 1. Player Physics & Action Input
    let move = 0;
    if (this.keys?.LEFT.isDown || this.keys?.A.isDown || this.touchDir.left) move -= 1;
    if (this.keys?.RIGHT.isDown || this.keys?.D.isDown || this.touchDir.right) move += 1;

    if (move !== 0 && this.pPoseTimer <= 0) {
      this.pFacing = move > 0 ? 1 : -1;
      this.pvx = move * 310;
      if (this.pOnGround) {
        this.pPose = 'run';
        this.pWalkPhase += dt;
      }
    } else if (this.pPoseTimer <= 0) {
      this.pvx *= 0.82;
      if (this.pOnGround) {
        this.pPose = 'idle';
        this.pWalkPhase += dt;
      }
    } else {
      this.pvx *= 0.88;
    }

    if (this.keys) {
      if (Phaser.Input.Keyboard.JustDown(this.keys.UP) || Phaser.Input.Keyboard.JustDown(this.keys.W) || Phaser.Input.Keyboard.JustDown(this.keys.SPACE)) {
        this.performJump();
      }
      if (Phaser.Input.Keyboard.JustDown(this.keys.J)) this.performPunch();
      if (Phaser.Input.Keyboard.JustDown(this.keys.K)) this.performKick();
      if (Phaser.Input.Keyboard.JustDown(this.keys.L)) this.performWeaponSkill();
      if (Phaser.Input.Keyboard.JustDown(this.keys.U)) this.performRageBurst();
      if (Phaser.Input.Keyboard.JustDown(this.keys.SHIFT)) this.performShieldDash();
    }

    this.pvy += 1450 * dt;
    this.px = Phaser.Math.Clamp(this.px + this.pvx * dt, 70, this.arenaW - 70);
    this.py += this.pvy * dt;
    if (this.py >= this.groundY) {
      this.py = this.groundY;
      this.pvy = 0;
      this.pOnGround = true;
    }

    if (this.pPoseTimer > 0) this.pPoseTimer -= dt;
    if (this.pAttackCooldown > 0) this.pAttackCooldown -= dt;
    if (this.pInvulnTimer > 0) this.pInvulnTimer -= dt;
    if (this.comboDecayTimer > 0) {
      this.comboDecayTimer -= dt;
      if (this.comboDecayTimer <= 0) this.combo = 0;
    }
    this.energy = Math.min(this.maxEnergy, this.energy + dt * 5);

    this.playerContainer.setPosition(this.px, this.py);
    this.playerContainer.setAlpha(this.pInvulnTimer > 0 && Math.floor(this.pInvulnTimer * 18) % 2 === 0 ? 0.5 : 1);
    const w = getWeaponById(this.world.inventory.equippedWeaponId);
    drawStickHero(this.playerG, this.pPose, this.pWalkPhase, w, this.pFacing, this.rage >= 100);
    this.playerShieldArc.setFillStyle(0x38bdf8, this.shieldHits > 0 ? 0.2 : 0);
    this.playerShieldArc.setStrokeStyle(3.5, 0x7dd3fc, this.shieldHits > 0 ? 0.92 : 0);

    // 2. Zombies AI & Physics
    for (const z of this.zombies) {
      if (z.isDead) continue;
      if (z.hurtTimer > 0) z.hurtTimer -= dt;
      if (z.attackCooldown > 0) z.attackCooldown -= dt;

      const dist = Math.abs(this.px - z.x);
      z.facing = this.px >= z.x ? 1 : -1;

      if (z.hurtTimer <= 0) {
        if (z.isWindingUp) {
          z.windupTimer -= dt;
          if (z.windupTimer <= 0) {
            z.isWindingUp = false;
            z.telegraph?.setVisible(false);
            z.attackCooldown = z.archetype === 'boss' ? 1.55 : 1.75;
            if (z.archetype === 'spitter') {
              const p = this.add.circle(z.x + 20 * z.facing, z.y - 46, 9, 0xf97316, 0.95).setDepth(15);
              this.projectiles.push({
                x: p.x,
                y: p.y,
                vx: z.facing * 320,
                vy: 0,
                fromPlayer: false,
                damage: z.attackDamage,
                pierce: false,
                hitIds: new Set(),
                visual: p,
                lifeMs: 2200,
              });
            } else if (dist < (z.archetype === 'boss' ? 125 : 88) && Math.abs(this.py - z.y) < 80) {
              this.damagePlayer(z.attackDamage);
              if (z.archetype === 'boss') z.vx = z.facing * 240;
            }
          }
        } else if (z.archetype === 'spitter' && dist < 340 && dist > 140 && z.attackCooldown <= 0) {
          z.isWindingUp = true;
          z.windupTimer = 0.45;
          z.telegraph?.setVisible(true);
        } else if (dist > (z.archetype === 'boss' ? 88 : 66)) {
          z.vx = z.facing * z.speed;
          z.walkPhase += dt;
          if (z.archetype === 'leaper' && z.y >= this.groundY && dist < 210 && z.attackCooldown <= 0) {
            z.vy = -440;
            z.vx = z.facing * 250;
            z.attackCooldown = 2.0;
          }
        } else {
          z.vx *= 0.8;
          if (z.attackCooldown <= 0) {
            z.isWindingUp = true;
            z.windupTimer = z.archetype === 'boss' ? 0.55 : 0.42;
            z.telegraph?.setVisible(true);
          }
        }
      } else {
        z.vx *= 0.9;
      }

      z.vy += 1350 * dt;
      z.x = Phaser.Math.Clamp(z.x + z.vx * dt, 55, this.arenaW - 55);
      z.y += z.vy * dt;
      if (z.y >= this.groundY) {
        z.y = this.groundY;
        z.vy = 0;
      }
      z.container.setPosition(z.x, z.y);
      drawStickZombie(z.bodyG, z.archetype, z.walkPhase, z.facing, z.isWindingUp, z.hurtTimer > 0, z.accentColor);
      z.hpBarFill.displayWidth = z.hpBarBg.width * (z.hp / Math.max(1, z.maxHp));
      if (z.shieldRing) {
        z.shieldRing.setFillStyle(0x38bdf8, z.shieldHp > 0 ? 0.22 : 0);
        z.shieldRing.setStrokeStyle(3.5, 0x7dd3fc, z.shieldHp > 0 ? 0.92 : 0);
      }
    }

    // 3. Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.lifeMs -= delta;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.visual.setPosition(pr.x, pr.y);

      let remove = pr.lifeMs <= 0 || pr.x < 0 || pr.x > this.arenaW;
      if (!remove && pr.fromPlayer) {
        for (const z of this.zombies) {
          if (!z.isDead && !pr.hitIds.has(z.id) && Math.abs(pr.x - z.x) < 40 && Math.abs(pr.y - (z.y - 44)) < 58) {
            pr.hitIds.add(z.id);
            this.damageZombie(z, pr.damage, pr.vx > 0 ? 180 : -180, -140, false);
            if (!pr.pierce) { remove = true; break; }
          }
        }
      } else if (!remove && !pr.fromPlayer) {
        if (Math.abs(pr.x - this.px) < 30 && Math.abs(pr.y - (this.py - 38)) < 48) {
          this.damagePlayer(pr.damage);
          remove = true;
        }
      }
      if (remove) {
        pr.visual.destroy();
        this.projectiles.splice(i, 1);
      }
    }

    // 4. Pickups
    for (const o of this.orbs) {
      if (o.collected) continue;
      o.vy += 900 * dt;
      o.y = Math.min(this.groundY - 12, o.y + o.vy * dt);
      if (o.y >= this.groundY - 12) o.vy = 0;
      o.sprite.setPosition(o.x, o.y);
      o.label.setPosition(o.x, o.y - 16);

      if (Math.abs(this.px - o.x) < 42 && Math.abs(this.py - 28 - o.y) < 52) {
        o.collected = true;
        o.sprite.destroy();
        o.label.destroy();
        if (o.kind === 'hp') {
          this.hp = Math.min(this.maxHp, this.hp + 20);
          spawnDamageText(this, this.px, this.py - 76, '+20 HP', { isHeal: true });
        } else {
          this.battleGemsEarned += o.amount;
        }
      }
    }

    // 5. Kito follows Alex & HUD sync
    this.kitoEntity.container.x = Phaser.Math.Linear(this.kitoEntity.container.x, this.px - 65 * this.pFacing, 0.08);
    this.kitoEntity.container.y = Phaser.Math.Linear(this.kitoEntity.container.y, this.py - 120, 0.08);

    this.hpFill.displayWidth = 185 * (this.hp / Math.max(1, this.maxHp));
    this.enFill.displayWidth = 185 * (this.energy / this.maxEnergy);
    this.rageFill.displayWidth = 185 * (this.rage / 100);
    this.comboBanner.setText(this.combo > 0 ? `COMBO x${this.combo}!` : 'COMBO x0');

    this.onArenaUpdate(dt);
  }

  protected abstract onArenaUpdate(dt: number): void;

  protected finishBrawlerBattle(victory: boolean): void {
    if (this.battleEnded) return;
    this.battleEnded = true;

    const inv = this.world.inventory;
    const masteryRec = this.world.masteryRecords.find(r => r.islandId === this.launch.island.id);
    const sessionId = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `brawl-${Date.now()}`;

    // Credit mastery attempt even from pure brawler victory using the unlocked island objective
    const q = this.bridge.nextQuestion(victory ? 3 : 1, this.launch.isBoss ? 'boss' : 'combat');
    const attempts =
      this.knowledgeAttempts.length > 0
        ? this.knowledgeAttempts
        : [
            {
              questionId: q.questionId,
              objectiveId: q.objectiveId,
              topic: q.topic,
              difficulty: q.difficulty,
              attempts: 1,
              correct: victory,
              hintUsed: false,
              timeSpentMs: 4200,
            },
          ];

    const grant: RewardGrantOutput = processBattleRewards({
      sessionId,
      subjectId: this.launch.subjectId,
      islandId: this.launch.island.id,
      islandName: this.launch.island.name,
      isBoss: this.launch.isBoss,
      victory,
      enemy: this.launch.enemy,
      boss: this.launch.boss,
      grade: this.launch.grade,
      currentXp: this.world.xp,
      inventory: {
        ...inv,
        gems: inv.gems + this.battleGemsEarned,
      },
      existingMastery: masteryRec,
      attempts,
      damageDealt: this.totalDamageDealt,
      maxCombo: this.maxCombo,
    });

    const nextDefeated = [...this.defeatedEnemyIds];
    if (victory && this.launch.enemy && !nextDefeated.includes(this.launch.enemy.id)) {
      nextDefeated.push(this.launch.enemy.id);
    }

    this.world.onBattleCompleted?.(grant);

    this.time.delayedCall(650, () => {
      if (!this.sys.isActive()) return;
      this.scene.start('VictoryScene', {
        world: this.world,
        launch: this.launch,
        result: grant,
        defeatedEnemyIds: nextDefeated,
      });
    });
  }

  protected retreatToIsland(): void {
    this.world.onBattleStateChange?.(false);
    this.scene.start('IslandExploreScene', {
      world: this.world,
      island: this.launch.island,
      islandIndex: this.launch.islandIndex,
      defeatedEnemyIds: this.defeatedEnemyIds,
    });
  }
}
