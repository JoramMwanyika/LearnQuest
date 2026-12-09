import { expandedIslandSets, expandedSubjects } from '../../curriculum';
import { applyAttemptsToMastery } from '../../learning/mastery';
import type {
  BattleQuestionAttempt,
  BossDef,
  EnemyDef,
  PlayerInventoryState,
  PostBattleSummary,
  StudentMasteryRecord,
  SubjectId,
} from '../../types';
import { getShieldById, getWeaponById, RELIC_REGISTRY } from './WeaponSystem';

export interface RewardGrantInput {
  sessionId: string;
  subjectId: SubjectId;
  islandId: string;
  islandName: string;
  isBoss: boolean;
  victory: boolean;
  enemy?: EnemyDef;
  boss?: BossDef;
  grade: number;
  currentXp: number;
  inventory: PlayerInventoryState;
  existingMastery?: StudentMasteryRecord;
  attempts: BattleQuestionAttempt[];
  damageDealt: number;
  maxCombo: number;
}

export interface RewardGrantOutput {
  summary: PostBattleSummary;
  updatedInventory: PlayerInventoryState;
  updatedMastery: StudentMasteryRecord;
}

export function processBattleRewards(input: RewardGrantInput): RewardGrantOutput {
  const prevMastery = input.existingMastery?.masteryScore ?? 0;
  const updatedMastery = applyAttemptsToMastery(
    input.existingMastery,
    input.subjectId,
    input.islandId,
    input.attempts,
    input.victory && input.isBoss
  );

  const inv: PlayerInventoryState = {
    ...input.inventory,
    ownedWeaponIds: [...input.inventory.ownedWeaponIds],
    weaponLevels: { ...input.inventory.weaponLevels },
    ownedRelicIds: [...input.inventory.ownedRelicIds],
    earnedBadges: [...input.inventory.earnedBadges],
    achievements: [...input.inventory.achievements],
  };

  let xpEarned = 0;
  let gemsEarned = 0;
  let starsEarned = 0;
  let newWeaponUnlocked: string | undefined;
  let newRelicUnlocked: string | undefined;
  let newBadgeUnlocked: string | undefined;
  let nextIslandUnlocked: string | undefined;

  if (input.victory) {
    const gradeBonus = Math.max(0, input.grade - 7) * 10;
    if (input.isBoss && input.boss) {
      xpEarned = input.boss.rewardXp + gradeBonus;
      gemsEarned = input.boss.rewardGems;
      starsEarned = input.boss.rewardStars;

      if (input.boss.weaponDropId && !inv.ownedWeaponIds.includes(input.boss.weaponDropId)) {
        inv.ownedWeaponIds.push(input.boss.weaponDropId);
        inv.weaponLevels[input.boss.weaponDropId] = 1;
        inv.equippedWeaponId = input.boss.weaponDropId;
        newWeaponUnlocked = getWeaponById(input.boss.weaponDropId).name;
      }
      if (input.boss.shieldUpgradeId && inv.equippedShieldId !== input.boss.shieldUpgradeId) {
        inv.equippedShieldId = input.boss.shieldUpgradeId;
        inv.shieldLevel = Math.max(inv.shieldLevel, 2);
        getShieldById(input.boss.shieldUpgradeId);
      }
      if (input.boss.relicDropId && !inv.ownedRelicIds.includes(input.boss.relicDropId)) {
        inv.ownedRelicIds.push(input.boss.relicDropId);
        const relic = RELIC_REGISTRY.find(r => r.id === input.boss!.relicDropId);
        if (relic) newRelicUnlocked = relic.name;
      }

      const subj = expandedSubjects.find(s => s.id === input.subjectId);
      if (subj && !inv.earnedBadges.includes(subj.badgeName)) {
        inv.earnedBadges.push(subj.badgeName);
        newBadgeUnlocked = subj.badgeName;
      }

      const bossAch = `Defeated ${input.boss.name}`;
      if (!inv.achievements.includes(bossAch)) inv.achievements.push(bossAch);
    } else if (input.enemy) {
      xpEarned = input.enemy.rewardXp + Math.round(gradeBonus / 2);
      gemsEarned = input.enemy.rewardGems;
      starsEarned = 1;
    }

    if (input.maxCombo >= 3 && !inv.achievements.includes('3x Knowledge Combo')) {
      inv.achievements.push('3x Knowledge Combo');
    }

    inv.gems += gemsEarned;
    inv.stars += starsEarned;

    // Check which island unlocked with this new XP!
    const projectedXp = input.currentXp + xpEarned;
    const islands = expandedIslandSets[input.subjectId];
    const newlyUnlocked = islands.find(
      isl => isl.requiredXp > input.currentXp && isl.requiredXp <= projectedXp
    );
    if (newlyUnlocked) {
      nextIslandUnlocked = newlyUnlocked.name;
    }
  } else {
    // Encouraging participation XP so students can keep progressing and revising
    xpEarned = Math.max(5, input.attempts.filter(a => a.correct).length * 8);
    gemsEarned = 2;
    inv.gems += gemsEarned;
  }

  const conceptsLearned = [...new Set(input.attempts.filter(a => a.correct).map(a => a.topic))];
  const struggledTopics = [
    ...new Set(input.attempts.filter(a => !a.correct || a.attempts > 1).map(a => a.topic)),
  ];
  const conceptsMastered = updatedMastery.status === 'mastered' ? [updatedMastery.topic] : [];

  const recommendedRevision =
    struggledTopics.length > 0
      ? `Try Practice or Revision Mode on “${struggledTopics[0]}” using Kito's step-by-step hints.`
      : input.victory
        ? `Ready for the next island challenge in ${input.islandName}!`
        : `Review the Study Notes for ${input.islandName} and raise your Wisdom Shield during tough questions.`;

  const summary: PostBattleSummary = {
    sessionId: input.sessionId,
    subjectId: input.subjectId,
    islandId: input.islandId,
    islandName: input.islandName,
    enemyName: input.boss ? input.boss.name : input.enemy?.name ?? 'Guardian',
    isBoss: input.isBoss,
    victory: input.victory,
    xpEarned,
    gemsEarned,
    starsEarned,
    newWeaponUnlocked,
    newRelicUnlocked,
    newBadgeUnlocked,
    nextIslandUnlocked,
    damageDealt: input.damageDealt,
    maxCombo: input.maxCombo,
    masteryDelta: updatedMastery.masteryScore - prevMastery,
    newMasteryScore: updatedMastery.masteryScore,
    conceptsLearned: conceptsLearned.length > 0 ? conceptsLearned : [input.islandName],
    struggledTopics,
    conceptsMastered,
    recommendedRevision,
    attempts: input.attempts,
    completedAt: new Date().toISOString(),
  };

  return {
    summary,
    updatedInventory: inv,
    updatedMastery,
  };
}
