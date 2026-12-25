import { useState } from 'react';
import { BookOpen, Check, Lock, Sparkles, X } from 'lucide-react';
import {
  getJournalCardsForIsland,
  getJournalText,
  type JournalCardDef,
} from '../learning/discoveryJournal';
import type { Island, Language, QuestCheckpointId, SubjectId } from '../types';

interface Props {
  isOpen: boolean;
  subjectId: SubjectId;
  island: Island;
  language: Language;
  completedCheckpoints: QuestCheckpointId[];
  crateOpened: boolean;
  comeback?: { available: boolean; daysAway: number; topics: string[] };
  onClose: () => void;
  onClaimRevisionGems: (gems: number, message: string) => void;
}

const UNLOCK_LABELS: Record<QuestCheckpointId, { en: string; sw: string }> = {
  'trail-gate': { en: 'Trail Gate', sw: 'Lango la Njia' },
  'puzzle-ruins': { en: 'Puzzle Ruins', sw: 'Magofu ya Fumbo' },
  'guardian-bridge': { en: 'Guardian Bridge', sw: 'Daraja la Mlinzi' },
  'final-crate': { en: 'Treasure Crate', sw: 'Sanduku la Hazina' },
};

export default function DiscoveryJournalModal({
  isOpen,
  subjectId,
  island,
  language,
  completedCheckpoints,
  crateOpened,
  comeback,
  onClose,
  onClaimRevisionGems,
}: Props) {
  const sw = language === 'sw';
  const cards = getJournalCardsForIsland(subjectId, island.id);
  const [activeCard, setActiveCard] = useState<JournalCardDef | null>(null);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [revisedIds, setRevisedIds] = useState<string[]>([]);

  if (!isOpen) return null;

  const isUnlocked = (cp: QuestCheckpointId) =>
    completedCheckpoints.includes(cp) || (cp === 'final-crate' && crateOpened);

  const unlockedCount = cards.filter(c => isUnlocked(c.checkpointId)).length;

  function openRevision(card: JournalCardDef) {
    setActiveCard(card);
    setSelectedOpt(null);
  }

  function pickRevisionOption(card: JournalCardDef, idx: number) {
    setSelectedOpt(idx);
    if (idx === card.quickCheckAnswer && !revisedIds.includes(card.id)) {
      setRevisedIds(prev => [...prev, card.id]);
      onClaimRevisionGems(
        3,
        sw ? 'Umekumbuka vizuri! +3 Vito vya marudio.' : 'Great recall! +3 revision gems.'
      );
    }
  }

  return (
    <div className="modal-backdrop lesson-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="lesson-modal lesson-modal-clean journal-modal" role="dialog" aria-modal="true" aria-label="Discovery Journal">
        <div className="lesson-clean-header">
          <div className="lesson-clean-title-wrap">
            <span className="lesson-clean-emoji" aria-hidden="true"><BookOpen size={22} /></span>
            <div>
              <span className="lesson-clean-eyebrow">
                {sw ? 'DAFTARI LA UGUNDUZI' : 'DISCOVERY JOURNAL'} · {unlockedCount}/{cards.length}
              </span>
              <h2>{island.name}</h2>
            </div>
          </div>
          <button type="button" className="modal-close lesson-clean-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {comeback?.available && (
          <div className="comeback-banner">
            <Sparkles size={16} />
            <div>
              <strong>{sw ? 'Hazina Iliyopotea Imepatikana!' : 'Lost Treasure Found!'}</strong>
              <p>
                {sw
                  ? `Karibu tena! Ulipumzika siku ${comeback.daysAway}. Pitia kadi yoyote hapa chini kwa marudio ya hiari — hakuna adhabu!`
                  : `Welcome back after ${comeback.daysAway} days! Replay any card below for optional bonus gems — no penalty.`}
              </p>
            </div>
          </div>
        )}

        {activeCard ? (
          (() => {
            const text = getJournalText(activeCard, language);
            const isRight = selectedOpt === activeCard.quickCheckAnswer;
            return (
              <div className="journal-detail-card">
                <div className="journal-detail-head">
                  <span className="journal-detail-emoji">{activeCard.emoji}</span>
                  <h3>{text.title}</h3>
                </div>
                <p className="journal-idea">{text.keyIdea}</p>
                <div className="journal-kenya-box">
                  <strong>{sw ? '🇰🇪 Mfano wa Kenya' : '🇰🇪 Real Kenyan Example'}</strong>
                  <p>{text.kenyaExample}</p>
                </div>

                <div className="journal-quiz-box">
                  <strong>{text.question}</strong>
                  <div className="answer-list lesson-clean-answers">
                    {text.options.map((opt, idx) => {
                      const chosen = selectedOpt === idx;
                      const right = chosen && idx === activeCard.quickCheckAnswer;
                      const wrong = chosen && idx !== activeCard.quickCheckAnswer;
                      return (
                        <button
                          key={opt}
                          type="button"
                          className={`answer-option ${right ? 'is-right' : ''} ${wrong ? 'is-wrong' : ''}`}
                          onClick={() => pickRevisionOption(activeCard, idx)}
                        >
                          <span className="answer-letter">{String.fromCharCode(65 + idx)}</span>
                          <span className="answer-text">{opt}</span>
                          {right && <Check size={16} className="answer-check" />}
                        </button>
                      );
                    })}
                  </div>
                  {isRight && (
                    <div className="feedback right lesson-clean-feedback">
                      <Check size={15} /> {sw ? 'Umepatia! Marudio mazuri.' : 'Spot on! Great quick revision.'}
                    </div>
                  )}
                </div>

                <div className="lesson-actions lesson-clean-actions">
                  <button type="button" className="secondary-button" onClick={() => setActiveCard(null)}>
                    {sw ? 'Rudi kwenye Kadi' : 'Back to Cards'}
                  </button>
                  <button type="button" className="primary-button" onClick={onClose}>
                    {sw ? 'Maliza' : 'Done'}
                  </button>
                </div>
              </div>
            );
          })()
        ) : (
          <div className="journal-grid">
            {cards.map(card => {
              const unlocked = isUnlocked(card.checkpointId);
              const text = getJournalText(card, language);
              return (
                <button
                  key={card.id}
                  type="button"
                  disabled={!unlocked}
                  className={`journal-card ${unlocked ? 'is-unlocked' : 'is-locked'}`}
                  onClick={() => unlocked && openRevision(card)}
                >
                  <span className="journal-card-icon">{unlocked ? card.emoji : <Lock size={18} />}</span>
                  <strong>{unlocked ? text.title : UNLOCK_LABELS[card.checkpointId][language]}</strong>
                  <small>
                    {unlocked
                      ? sw ? 'Gusa kurudia' : 'Tap to revise'
                      : sw ? `Fungua: ${UNLOCK_LABELS[card.checkpointId].sw}` : `Clear ${UNLOCK_LABELS[card.checkpointId].en}`}
                  </small>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
