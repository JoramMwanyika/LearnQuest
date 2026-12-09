import { BookOpen, CheckCircle2, RefreshCw, Sparkles, Trophy, X } from 'lucide-react';
import { getOverallMasteryScore, getRecommendedRevisionTopics } from '../learning/mastery';
import type { PostBattleSummary, StudentMasteryRecord, SubjectId } from '../types';

interface Props {
  summary: PostBattleSummary | null;
  masteryRecords: StudentMasteryRecord[];
  subjectId: SubjectId;
  playerLevel: number;
  playerXp: number;
  onClose: () => void;
  onLaunchStudyMode: (islandId: string, mode: 'study' | 'practice' | 'revision') => void;
}

export default function MasterySummaryModal({
  summary,
  masteryRecords,
  subjectId,
  playerLevel,
  playerXp,
  onClose,
  onLaunchStudyMode,
}: Props) {
  const overallMastery = getOverallMasteryScore(masteryRecords);
  const subjectRecords = masteryRecords.filter(r => r.subjectId === subjectId);
  const revisionQueue = getRecommendedRevisionTopics(subjectRecords.length > 0 ? subjectRecords : masteryRecords);

  return (
    <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="cloud-modal rpg-modal">
        <button className="modal-close" onClick={onClose} aria-label="Close Mastery Summary"><X /></button>
        <div className="eyebrow"><Trophy size={15} /> {summary ? 'POST-BATTLE LEARNING REPORT' : 'LEARNING & MASTERY PROFILE'}</div>
        <h2>{summary ? `${summary.enemyName} Encounter Summary` : 'Knowledge Mastery Progress'}</h2>
        <p>Game Level reflects adventure XP, while Knowledge Mastery tracks curriculum accuracy, depth, and independent reasoning.</p>

        <div className="inventory-grid">
          <div className="inv-slot"><span>🎮</span><b>Lv.{playerLevel}</b><small>{playerXp} Adventure XP</small></div>
          <div className="inv-slot"><span>🧠</span><b>{overallMastery}%</b><small>Overall Mastery</small></div>
          <div className="inv-slot"><span>🔥</span><b>{summary ? `x${summary.maxCombo}` : masteryRecords.filter(r => r.status === 'mastered').length}</b><small>{summary ? 'Best Combo' : 'Topics Mastered'}</small></div>
          <div className="inv-slot"><span>👑</span><b>{masteryRecords.filter(r => r.bossDefeated).length}</b><small>Bosses Defeated</small></div>
        </div>

        {summary && (
          <div className="summary-card">
            <div className="summary-row">
              <strong>Rewards Earned:</strong>
              <span>+{summary.xpEarned} XP · +{summary.gemsEarned} Gems · +{summary.starsEarned} Stars</span>
            </div>
            {summary.newWeaponUnlocked && (
              <div className="summary-unlock"><Sparkles size={15} /> New Weapon Unlocked: <b>{summary.newWeaponUnlocked}</b></div>
            )}
            {summary.newRelicUnlocked && (
              <div className="summary-unlock"><Sparkles size={15} /> Relic Claimed: <b>{summary.newRelicUnlocked}</b></div>
            )}
            {summary.nextIslandUnlocked && (
              <div className="summary-unlock"><CheckCircle2 size={15} /> Next Island Unlocked: <b>{summary.nextIslandUnlocked}</b></div>
            )}
            <div className="summary-row">
              <strong>What You Practised:</strong>
              <span>{summary.conceptsLearned.join(', ')}</span>
            </div>
            {summary.struggledTopics.length > 0 && (
              <div className="summary-row warn">
                <strong>Needs Attention:</strong>
                <span>{summary.struggledTopics.join(', ')}</span>
              </div>
            )}
            <div className="summary-reco">
              <b>Kito's Recommendation:</b> {summary.recommendedRevision}
            </div>
            <div className="summary-actions">
              <button type="button" className="rpg-mini-btn equip" onClick={() => onLaunchStudyMode(summary.islandId, 'study')}>
                <BookOpen size={14} /> Study Mode
              </button>
              <button type="button" className="rpg-mini-btn upgrade" onClick={() => onLaunchStudyMode(summary.islandId, 'revision')}>
                <RefreshCw size={14} /> Revision Practice
              </button>
            </div>
          </div>
        )}

        <h3 className="rpg-section-title">Curriculum Objectives Mastery</h3>
        <div className="armory-list">
          {masteryRecords.length === 0 ? (
            <span className="muted-note">Explore an island, battle enemies, or practice missions to build your curriculum profile.</span>
          ) : (
            (revisionQueue.length > 0 ? masteryRecords : subjectRecords).map(rec => (
              <div key={rec.objectiveId} className="armory-item">
                <div>
                  <strong>{rec.topic}</strong>
                  <small>{rec.learningObjective}</small>
                  <div className="armory-meta">
                    <span className={`status-pill ${rec.status}`}>{rec.status.replace('-', ' ')}</span>
                    <span>Mastery {rec.masteryScore}%</span>
                    <span>Accuracy {rec.correct}/{Math.max(1, rec.attempted)}</span>
                    {rec.bossDefeated && <span>👑 Boss Cleared</span>}
                  </div>
                </div>
                <div className="armory-actions">
                  <button
                    type="button"
                    className="rpg-mini-btn equip"
                    onClick={() => onLaunchStudyMode(rec.islandId, 'practice')}
                  >
                    Practice
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
