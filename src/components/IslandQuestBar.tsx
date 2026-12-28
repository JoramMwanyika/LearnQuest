import { Check, Lock } from 'lucide-react';
import {
  QUEST_CHECKPOINTS,
  getCheckpointLabel,
  getCheckpointTag,
  isCheckpointUnlocked,
} from '../learning/treasureQuest';
import { getCheckpointLength } from '../learning/discoveryHarbourQuest';
import type { IslandQuestProgress, Language, QuestCheckpointId } from '../types';

interface Props {
  progress: IslandQuestProgress;
  activeCheckpoint: QuestCheckpointId;
  language: Language;
  islandId?: string;
  onSelectCheckpoint: (id: QuestCheckpointId) => void;
}

export default function IslandQuestBar({
  progress,
  activeCheckpoint,
  language,
  islandId,
  onSelectCheckpoint,
}: Props) {
  const effectiveIslandId = islandId ?? progress.islandId;
  return (
    <nav className="quest-trail" aria-label="Island Treasure Quest progress">
      {QUEST_CHECKPOINTS.map((cp, idx) => {
        const done = progress.completedCheckpoints.includes(cp.id) || (cp.id === 'final-crate' && progress.crateOpened);
        const unlocked = isCheckpointUnlocked(progress, cp.id);
        const active = activeCheckpoint === cp.id;
        const cpCount = getCheckpointLength(effectiveIslandId, cp.id);
        const tagText =
          cp.id === 'trail-gate'
            ? language === 'sw'
              ? `Taa ${cpCount}`
              : `Light ${cpCount} lanterns`
            : getCheckpointTag(cp, language);
        return (
          <div key={cp.id} className="quest-trail-node-wrap">
            <button
              type="button"
              className={`quest-node ${done ? 'is-done' : ''} ${active ? 'is-active' : ''} ${!unlocked ? 'is-locked' : ''}`}
              disabled={!unlocked}
              onClick={() => onSelectCheckpoint(cp.id)}
              title={`${getCheckpointLabel(cp, language)} · ${tagText}`}
            >
              <span className="quest-node-circle">
                {done ? <Check size={14} strokeWidth={3} /> : !unlocked ? <Lock size={12} /> : cp.emoji}
              </span>
              <span className="quest-node-text">
                <strong>{getCheckpointLabel(cp, language)}</strong>
                <small>{tagText}</small>
              </span>
            </button>
            {idx < QUEST_CHECKPOINTS.length - 1 && (
              <span className={`quest-trail-line ${done ? 'is-done' : ''}`} aria-hidden="true" />
            )}
          </div>
        );
      })}
    </nav>
  );
}
