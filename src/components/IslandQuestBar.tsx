import { Check, Lock } from 'lucide-react';
import {
  QUEST_CHECKPOINTS,
  getCheckpointLabel,
  getCheckpointTag,
  isCheckpointUnlocked,
} from '../learning/treasureQuest';
import type { IslandQuestProgress, Language, QuestCheckpointId } from '../types';

interface Props {
  progress: IslandQuestProgress;
  activeCheckpoint: QuestCheckpointId;
  language: Language;
  onSelectCheckpoint: (id: QuestCheckpointId) => void;
}

export default function IslandQuestBar({
  progress,
  activeCheckpoint,
  language,
  onSelectCheckpoint,
}: Props) {
  return (
    <nav className="quest-trail" aria-label="Island Treasure Quest progress">
      {QUEST_CHECKPOINTS.map((cp, idx) => {
        const done = progress.completedCheckpoints.includes(cp.id) || (cp.id === 'final-crate' && progress.crateOpened);
        const unlocked = isCheckpointUnlocked(progress, cp.id);
        const active = activeCheckpoint === cp.id;
        return (
          <div key={cp.id} className="quest-trail-node-wrap">
            <button
              type="button"
              className={`quest-node ${done ? 'is-done' : ''} ${active ? 'is-active' : ''} ${!unlocked ? 'is-locked' : ''}`}
              disabled={!unlocked}
              onClick={() => onSelectCheckpoint(cp.id)}
              title={`${getCheckpointLabel(cp, language)} · ${getCheckpointTag(cp, language)}`}
            >
              <span className="quest-node-circle">
                {done ? <Check size={14} strokeWidth={3} /> : !unlocked ? <Lock size={12} /> : cp.emoji}
              </span>
              <span className="quest-node-text">
                <strong>{getCheckpointLabel(cp, language)}</strong>
                <small>{getCheckpointTag(cp, language)}</small>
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
