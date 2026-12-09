import { getQuestionTutorHint } from '../../ai/tutor';
import { BossController } from './BossController';
import { CombatAI } from './CombatAI';
import { CombatEventBus, type BattleLaunchPayload } from './CombatEventBus';
import { CombatStateMachine } from './CombatStateMachine';
import { ComboSystem } from './ComboSystem';
import { calculatePlayerAttackDamage } from './DamageSystem';
import { EnemyCombat } from './EnemyCombat';
import { PlayerCombat } from './PlayerCombat';
import { QuestionCombatBridge } from './QuestionCombatBridge';
import { processBattleRewards, type RewardGrantOutput } from './RewardSystem';
import type {
  DifficultyTier,
  PlayerInventoryState,
  PostBattleSummary,
  StudentMasteryRecord,
} from '../../types';

export interface CombatCallbacks {
  onComplete: (result: RewardGrantOutput) => void;
  onSpeak?: (text: string) => void;
}

export class CombatManager {
  readonly bus = new CombatEventBus();
  readonly fsm = new CombatStateMachine();
  readonly combo = new ComboSystem();
  readonly ai = new CombatAI();
  readonly player: PlayerCombat;
  readonly bridge: QuestionCombatBridge;
  readonly enemy?: EnemyCombat;
  readonly boss?: BossController;

  private readonly payload: BattleLaunchPayload;
  private readonly inventory: PlayerInventoryState;
  private readonly masteryRecord?: StudentMasteryRecord;
  private readonly callbacks: CombatCallbacks;
  private readonly sessionId = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `battle-${Date.now()}`;

  private currentIntent: 'attack' | 'shield' | 'burst' | 'boss-phase' = 'attack';
  private totalDamageDealt = 0;
  private playerMissedLast = false;

  constructor(
    payload: BattleLaunchPayload,
    inventory: PlayerInventoryState,
    masteryRecord: StudentMasteryRecord | undefined,
    callbacks: CombatCallbacks
  ) {
    this.payload = payload;
    this.inventory = inventory;
    this.masteryRecord = masteryRecord;
    this.callbacks = callbacks;

    this.player = new PlayerCombat(payload.xp, masteryRecord?.masteryScore ?? 0, inventory);
    this.bridge = new QuestionCombatBridge(payload.subjectId, payload.island.id, payload.grade, payload.language);

    if (payload.isBoss && payload.boss) {
      this.boss = new BossController(payload.boss);
      this.fsm.reset('BOSS_INTRO');
    } else if (payload.enemy) {
      this.enemy = new EnemyCombat(payload.enemy);
      this.fsm.reset('ENCOUNTER');
    } else {
      throw new Error('CombatManager requires an enemy or boss definition');
    }
  }

  startEncounter(): void {
    this.emitSnapshots();
    if (this.boss) {
      const p1 = this.boss.currentPhase;
      this.bus.emit('boss:phase', {
        phase: p1.phase,
        title: p1.title,
        telegraphText: p1.telegraphText,
        kitoWarning: p1.kitoWarning,
        shieldAmount: p1.shieldAmount,
      });
      this.bus.emit('kito:react', {
        mood: 'warn',
        message: p1.kitoWarning,
        speakText: p1.kitoWarning,
      });
    } else if (this.enemy) {
      const msg = `${this.enemy.def.name} blocks your path! Answer to strike with your weapon!`;
      this.bus.emit('kito:react', { mood: 'encourage', message: msg, speakText: msg });
    }
    this.presentNextChallenge('attack');
  }

  presentNextChallenge(intent: 'attack' | 'shield' | 'burst' | 'boss-phase' = 'attack'): void {
    if (this.fsm.state === 'VICTORY' || this.fsm.state === 'DEFEAT') return;

    this.currentIntent =
      intent === 'attack' && this.boss?.finisherReady ? 'boss-phase' : intent;

    const diff: DifficultyTier = this.boss
      ? this.boss.getDifficultyForCurrentPhase()
      : this.enemy
        ? this.enemy.nextQuestionDifficulty()
        : 1;

    const q = this.bridge.nextQuestion(diff, this.boss ? 'boss' : 'combat');
    const prev = this.fsm.state;
    const res = this.fsm.transition('QUESTION');
    if (res.allowed) {
      this.bus.emit('state:changed', { from: prev, to: 'QUESTION' });
    }
    this.bus.emit('question:presented', {
      question: q,
      actionIntent: this.currentIntent,
      attemptNumber: 1,
    });
  }

  requestHint(): string {
    const res = this.bridge.requestHint();
    if (!res.hintText) return '';
    this.bus.emit('kito:react', {
      mood: 'hint',
      message: res.hintText,
      speakText: res.hintText,
    });
    this.callbacks.onSpeak?.(res.hintText);
    return res.hintText;
  }

  triggerShieldAction(): boolean {
    const stats = this.player.getStats();
    if (stats.energy < 20) {
      const msg = 'Not enough Energy for Wisdom Shield yet (needs 20 EN). Answer a question to charge up!';
      this.bus.emit('kito:react', { mood: 'encourage', message: msg });
      return false;
    }
    const shieldRes = this.player.activateWisdomShield(this.inventory);
    if (shieldRes.activated) {
      this.emitSnapshots();
      const msg = `Wisdom Shield active! Absorbs ${shieldRes.reductionPct}% damage for ${shieldRes.hits} hits.`;
      this.bus.emit('kito:react', { mood: 'celebrate', message: msg });
      return true;
    }
    return false;
  }

  triggerMasteryBurstAction(): boolean {
    if (!this.combo.isBurstReady) {
      const msg = `Charge Mastery Burst to 100% first (currently ${this.combo.charge}%).`;
      this.bus.emit('kito:react', { mood: 'encourage', message: msg });
      return false;
    }
    // Re-intent current challenge as a Burst attack if waiting for answer!
    this.currentIntent = 'burst';
    const active = this.bridge.getActiveSession();
    if (active) {
      this.bus.emit('question:presented', {
        question: active.question,
        actionIntent: 'burst',
        attemptNumber: Math.max(1, active.attempts + 1),
      });
    }
    this.bus.emit('kito:react', {
      mood: 'celebrate',
      message: 'MASTERY BURST ARMED! Answer right now for massive critical damage!',
    });
    return true;
  }

  submitAnswer(optionIndex: number): void {
    // Single-submission guard prevents duplicate attacks/rewards during animations
    if (!this.fsm.lockAnswer()) return;

    const evalRes = this.bridge.submitAnswer(optionIndex);
    const active = this.bridge.getActiveSession();
    if (evalRes.attemptRecord) {
      this.bus.emit('attempt:recorded', evalRes.attemptRecord);
    }

    if (!evalRes.correct) {
      this.playerMissedLast = true;
      const comboState = this.combo.registerMistake();
      this.player.setComboAndCharge(comboState.combo, this.combo.best, comboState.specialCharge);
      this.emitSnapshots();

      const hint =
        evalRes.hintSuggestion ??
        (active ? getQuestionTutorHint(active.question, this.payload.language, evalRes.attemptNumber) : '');

      this.bus.emit('answer:evaluated', {
        correct: false,
        attemptNumber: evalRes.attemptNumber,
        isCritical: false,
        explanation: evalRes.explanation,
        feedbackMessage: evalRes.feedbackMessage,
        hint,
        damageDealt: 0,
      });
      this.bus.emit('kito:react', {
        mood: 'sympathize',
        message: hint || evalRes.feedbackMessage,
        speakText: hint || evalRes.feedbackMessage,
      });

      if (evalRes.attemptNumber === 1) {
        // First wrong answer: do NOT reveal answer, allow safe retry immediately
        this.fsm.unlockAnswerForRetry();
      } else {
        // Second mistake: enemy takes a counter turn, then student retries
        this.fsm.transition('ANSWER_FEEDBACK');
        this.fsm.transition('ENEMY_TURN');
        this.executeEnemyCounter();
      }
      return;
    }

    // Correct answer!
    this.playerMissedLast = false;
    const noHintFirstTry = evalRes.attemptNumber === 1 && !evalRes.hintUsed;
    const isBurst = this.currentIntent === 'burst' && this.combo.consumeBurst();
    const comboState = this.combo.registerCorrect(noHintFirstTry);
    this.player.setComboAndCharge(comboState.combo, this.combo.best, isBurst ? 0 : comboState.specialCharge);
    this.player.gainEnergy(20);

    const enemyShield = this.boss ? this.boss.shieldHp : this.enemy?.shieldHp ?? 0;
    const dmg = calculatePlayerAttackDamage({
      weapon: this.player.getEquippedWeapon(),
      stats: this.player.getStats(),
      difficulty: active?.question.difficulty ?? 1,
      hintUsed: evalRes.hintUsed,
      attemptsOnQuestion: evalRes.attemptNumber,
      isBurst: isBurst || (this.boss?.finisherReady ?? false),
      enemyShieldRemaining: enemyShield,
    });

    this.totalDamageDealt += dmg.totalDamage;
    this.fsm.transition('ANSWER_FEEDBACK');

    this.bus.emit('answer:evaluated', {
      correct: true,
      attemptNumber: evalRes.attemptNumber,
      isCritical: dmg.isCritical,
      explanation: evalRes.explanation,
      feedbackMessage: evalRes.feedbackMessage,
      damageDealt: dmg.totalDamage,
    });

    this.bus.emit('kito:react', {
      mood: 'celebrate',
      message: dmg.isCritical ? 'CRITICAL KNOWLEDGE STRIKE! Brilliant thinking!' : 'Direct hit! Keep that combo glowing!',
    });

    const isFinisherMove = Boolean(this.boss?.finisherReady);
    this.fsm.transition(isFinisherMove ? 'FINISHING_MOVE' : 'PLAYER_ATTACK');

    this.bus.emit('combat:damage', {
      target: 'enemy',
      amount: dmg.hpDamage + dmg.shieldDamage,
      isCritical: dmg.isCritical,
      label: isFinisherMove
        ? `FINISHER! -${dmg.hpDamage + dmg.shieldDamage}`
        : isBurst
          ? `BURST! -${dmg.hpDamage + dmg.shieldDamage}`
          : dmg.shieldDamage > 0
            ? `SHIELD -${dmg.shieldDamage}`
            : undefined,
    });

    let inPhaseTransition = false;
    if (this.boss) {
      const outcome = this.boss.applyDamage(dmg.hpDamage, dmg.shieldDamage, isFinisherMove);
      this.emitSnapshots();

      if (outcome.defeated) {
        this.finishBattle(true);
        return;
      }
      if (outcome.phaseChanged && outcome.newPhase) {
        inPhaseTransition = true;
        this.fsm.transition('PHASE_TRANSITION');
        this.bus.emit('boss:phase', {
          phase: outcome.newPhase.phase,
          title: outcome.newPhase.title,
          telegraphText: outcome.newPhase.telegraphText,
          kitoWarning: outcome.newPhase.kitoWarning,
          shieldAmount: outcome.newPhase.shieldAmount,
        });
        this.bus.emit('kito:react', {
          mood: 'warn',
          message: outcome.newPhase.kitoWarning,
          speakText: outcome.newPhase.kitoWarning,
        });
      }
    } else if (this.enemy) {
      const outcome = this.enemy.applyDamage(dmg.hpDamage, dmg.shieldDamage);
      this.emitSnapshots();

      if (outcome.defeated) {
        this.finishBattle(true);
        return;
      }
    }

    if (!inPhaseTransition) {
      this.fsm.transition('ENEMY_REACTION');
    }
  }

  /**
   * Called by Phaser scene after player-attack & enemy-hit animations complete.
   */
  advanceAfterReaction(): void {
    if (this.fsm.state === 'VICTORY' || this.fsm.state === 'DEFEAT') return;
    if (this.fsm.state === 'PHASE_TRANSITION') {
      this.presentNextChallenge('boss-phase');
      return;
    }
    this.fsm.transition('ENEMY_TURN');
    this.executeEnemyCounter();
  }

  private executeEnemyCounter(): void {
    if (this.boss) {
      const dmg = Math.round(this.boss.def.attack * (this.playerMissedLast ? 0.85 : 0.72));
      const hit = this.player.takeDamage(dmg);
      this.emitSnapshots();
      this.bus.emit('combat:damage', {
        target: 'player',
        amount: hit.finalDamage,
        blockedAmount: hit.blockedAmount,
        label: hit.blockedAmount > 0 ? `SHIELDED (-${hit.finalDamage})` : undefined,
      });
      if (hit.defeated) {
        this.finishBattle(false);
        return;
      }
    } else if (this.enemy) {
      const action = this.ai.decideTurnAction(this.enemy, this.playerMissedLast);
      if (action.damage > 0) {
        const hit = this.player.takeDamage(action.damage);
        this.emitSnapshots();
        this.bus.emit('combat:damage', {
          target: 'player',
          amount: hit.finalDamage,
          blockedAmount: hit.blockedAmount,
          label: hit.blockedAmount > 0 ? `BLOCKED ${hit.blockedAmount}` : undefined,
        });
        if (hit.defeated) {
          this.finishBattle(false);
          return;
        }
      } else {
        this.emitSnapshots();
        this.bus.emit('kito:react', { mood: 'warn', message: action.announcement });
      }
    }

    this.fsm.transition('NEXT_CHALLENGE');
    this.presentNextChallenge('attack');
  }

  private finishBattle(victory: boolean): void {
    if (!this.fsm.markRewardClaimed()) return;
    const targetState = victory ? 'VICTORY' : 'DEFEAT';
    const prev = this.fsm.state;
    this.fsm.transition(targetState);
    this.bus.emit('state:changed', { from: prev, to: targetState });

    const grant = processBattleRewards({
      sessionId: this.sessionId,
      subjectId: this.payload.subjectId,
      islandId: this.payload.island.id,
      islandName: this.payload.island.name,
      isBoss: this.payload.isBoss,
      victory,
      enemy: this.payload.enemy,
      boss: this.payload.boss,
      grade: this.payload.grade,
      currentXp: this.payload.xp,
      inventory: this.inventory,
      existingMastery: this.masteryRecord,
      attempts: this.bridge.getAllAttempts(),
      damageDealt: this.totalDamageDealt,
      maxCombo: this.combo.best,
    });

    this.bus.emit('battle:ended', grant.summary as PostBattleSummary);
    this.callbacks.onComplete(grant);
  }

  private emitSnapshots(): void {
    this.bus.emit('player:stats', this.player.getStats());
    if (this.boss) {
      this.bus.emit('enemy:updated', {
        hp: this.boss.hp,
        maxHp: this.boss.maxHp,
        shieldHp: this.boss.shieldHp,
        maxShieldHp: this.boss.maxShieldHp,
        name: this.boss.def.name,
        phase: this.boss.currentPhase.phase,
        totalPhases: this.boss.def.phases.length,
      });
    } else if (this.enemy) {
      this.bus.emit('enemy:updated', {
        hp: this.enemy.hp,
        maxHp: this.enemy.maxHp,
        shieldHp: this.enemy.shieldHp,
        maxShieldHp: this.enemy.maxShieldHp,
        name: this.enemy.def.name,
      });
    }
  }
}
