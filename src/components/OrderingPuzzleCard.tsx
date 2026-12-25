import { Check, RotateCcw, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { OrderingPuzzle } from '../learning/treasureQuest';
import type { Language } from '../types';

interface Props {
  puzzle: OrderingPuzzle;
  language: Language;
  onSolved: () => void;
  onEffortAttempt: () => void;
}

export default function OrderingPuzzleCard({
  puzzle,
  language,
  onSolved,
  onEffortAttempt,
}: Props) {
  const sw = language === 'sw';
  const shuffled = useMemo(() => {
    const items = puzzle.steps.map((text, correctIdx) => ({ text, correctIdx }));
    // Deterministic rotate/swap so it's never already solved
    return [items[2], items[0], items[3], items[1]].filter(Boolean);
  }, [puzzle]);

  const [picked, setPicked] = useState<number[]>([]);
  const [status, setStatus] = useState<'idle' | 'wrong' | 'right'>('idle');

  function togglePick(idx: number) {
    if (status === 'right') return;
    if (picked.includes(idx)) {
      setPicked(prev => prev.filter(p => p !== idx));
      setStatus('idle');
      return;
    }
    const next = [...picked, idx];
    setPicked(next);
    if (next.length === shuffled.length) {
      const isCorrect = next.every((sIdx, pos) => shuffled[sIdx].correctIdx === pos);
      if (isCorrect) {
        setStatus('right');
        onSolved();
      } else {
        setStatus('wrong');
        onEffortAttempt();
      }
    }
  }

  function reset() {
    setPicked([]);
    setStatus('idle');
  }

  return (
    <div className="puzzle-ruins-card">
      <div className="puzzle-ruins-head">
        <span>🧩 {sw ? puzzle.promptSw : puzzle.promptEn}</span>
        {picked.length > 0 && status !== 'right' && (
          <button type="button" className="puzzle-reset-btn" onClick={reset}>
            <RotateCcw size={13} /> {sw ? 'Anza upya' : 'Reset'}
          </button>
        )}
      </div>

      <div className="puzzle-step-list">
        {shuffled.map((item, idx) => {
          const orderNum = picked.indexOf(idx);
          const isPicked = orderNum !== -1;
          return (
            <button
              key={item.text}
              type="button"
              className={`puzzle-step-btn ${isPicked ? 'is-picked' : ''} ${status === 'right' ? 'is-right' : ''} ${status === 'wrong' ? 'is-wrong' : ''}`}
              onClick={() => togglePick(idx)}
            >
              <span className="puzzle-step-num">
                {status === 'right' ? <Check size={14} strokeWidth={3} /> : isPicked ? orderNum + 1 : '•'}
              </span>
              <span>{item.text}</span>
            </button>
          );
        })}
      </div>

      {status === 'wrong' && (
        <div className="puzzle-feedback is-wrong">
          {sw
            ? 'Karibu sana! +1 nyota ya juhudi. Gusa Anza upya ujaribu mpangilio mwingine.'
            : 'Nice try! +1 Effort Star. Tap Reset and try another order.'}
        </div>
      )}
      {status === 'right' && (
        <div className="puzzle-feedback is-right">
          <Sparkles size={14} />{' '}
          {sw ? 'Umepanga vizuri sana! Sasa jibu swali la fumbo.' : 'Puzzle cracked! Now solve the ruins challenge.'}
        </div>
      )}
    </div>
  );
}
