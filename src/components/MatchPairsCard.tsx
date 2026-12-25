import { Check } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { QuestMatchPair } from '../learning/discoveryHarbourQuest';
import type { Language } from '../types';

interface Props {
  pairs: QuestMatchPair[];
  language: Language;
  onComplete: () => void;
  onMistake: () => void;
}

export default function MatchPairsCard({ pairs, language, onComplete, onMistake }: Props) {
  const sw = language === 'sw';
  const rightOrder = useMemo(() => {
    const idxs = pairs.map((_, i) => i);
    // Deterministic shuffle so pairs are never aligned straight across
    if (idxs.length >= 4) return [idxs[2], idxs[0], idxs[3], idxs[1], ...idxs.slice(4)];
    return [...idxs].reverse();
  }, [pairs]);

  const [selectedLeft, setSelectedLeft] = useState<number | null>(null);
  const [matched, setMatched] = useState<number[]>([]);
  const [wrongFlash, setWrongFlash] = useState(false);

  function pickLeft(idx: number) {
    if (matched.includes(idx)) return;
    setSelectedLeft(idx);
    setWrongFlash(false);
  }

  function pickRight(originalIdx: number) {
    if (selectedLeft === null || matched.includes(originalIdx)) return;
    if (selectedLeft === originalIdx) {
      const next = [...matched, originalIdx];
      setMatched(next);
      setSelectedLeft(null);
      setWrongFlash(false);
      if (next.length === pairs.length) {
        onComplete();
      }
    } else {
      setWrongFlash(true);
      onMistake();
      window.setTimeout(() => setWrongFlash(false), 600);
    }
  }

  return (
    <div className={`match-pairs-grid ${wrongFlash ? 'is-shake' : ''}`}>
      <div className="match-col">
        {pairs.map((p, idx) => {
          const isMatched = matched.includes(idx);
          const isSelected = selectedLeft === idx;
          return (
            <button
              key={`L-${p.left}`}
              type="button"
              disabled={isMatched}
              className={`match-tile ${isMatched ? 'is-matched' : ''} ${isSelected ? 'is-selected' : ''}`}
              onClick={() => pickLeft(idx)}
            >
              <span>{sw ? p.leftSw : p.left}</span>
              {isMatched && <Check size={14} strokeWidth={3} />}
            </button>
          );
        })}
      </div>

      <div className="match-col">
        {rightOrder.map(origIdx => {
          const p = pairs[origIdx];
          const isMatched = matched.includes(origIdx);
          return (
            <button
              key={`R-${p.right}`}
              type="button"
              disabled={isMatched || selectedLeft === null}
              className={`match-tile is-right ${isMatched ? 'is-matched' : ''}`}
              onClick={() => pickRight(origIdx)}
            >
              <span>{sw ? p.rightSw : p.right}</span>
              {isMatched && <Check size={14} strokeWidth={3} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
