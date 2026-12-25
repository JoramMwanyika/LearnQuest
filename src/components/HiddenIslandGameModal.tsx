import { useMemo, useState } from 'react';
import { Check, Gem, Lock, RotateCcw, Sparkles, X } from 'lucide-react';
import type { Language, SubjectId } from '../types';

export type HiddenGameId = 'word-scramble' | 'memory-match';

interface WordPuzzleEntry {
  word: string;
  clue: string;
  clueSw: string;
}

const WORD_BANKS: Partial<Record<SubjectId, WordPuzzleEntry[]>> = {
  science: [
    { word: 'CIRCUIT', clue: 'A closed loop that carries electric current', clueSw: 'Mduara uliofungwa unaopitisha umeme' },
    { word: 'BATTERY', clue: 'Stores chemical energy to power a lamp', clueSw: 'Huhifadhi nishati kuwasha taa' },
    { word: 'COPPER', clue: 'Metal wire that conducts electricity well', clueSw: 'Metali inayopitisha umeme vizuri' },
    { word: 'SWITCH', clue: 'Opens or closes a circuit path', clueSw: 'Hufungua au kufunga njia ya umeme' },
    { word: 'ENERGY', clue: 'The ability to do work or make things glow', clueSw: 'Uwezo wa kufanya kazi' },
    { word: 'INSULATOR', clue: 'Material that blocks electricity for safety', clueSw: 'Nyenzo inayozuia umeme' },
  ],
  maths: [
    { word: 'RATIO', clue: 'Compares two quantities by division', clueSw: 'Hulinganisha kiasi viwili' },
    { word: 'ANGLE', clue: 'Turn between two meeting lines', clueSw: 'Mgeuko kati ya mistari miwili' },
    { word: 'MEDIAN', clue: 'Middle value of ordered data', clueSw: 'Thamani ya kati ya takwimu' },
    { word: 'FACTOR', clue: 'Number that divides another evenly', clueSw: 'Namba inayogawanya nyingine kamili' },
  ],
  english: [
    { word: 'SIMILE', clue: 'Comparison using like or as', clueSw: 'Ulinganisho kwa kutumia kama' },
    { word: 'AUTHOR', clue: 'Person who writes a story', clueSw: 'Mtu anayeandika hadithi' },
    { word: 'CLAUSE', clue: 'Group of words with a subject and verb', clueSw: 'Kundi la maneno yenye kiima' },
  ],
};

interface MemoryPair {
  id: string;
  term: string;
  match: string;
}

const MEMORY_BANKS: Partial<Record<SubjectId, MemoryPair[]>> = {
  science: [
    { id: 'bat', term: 'Battery', match: 'Energy source' },
    { id: 'cop', term: 'Copper', match: 'Conductor' },
    { id: 'rub', term: 'Rubber', match: 'Insulator' },
    { id: 'swi', term: 'Switch', match: 'Opens/closes loop' },
  ],
  maths: [
    { id: 'rt', term: '90°', match: 'Right angle' },
    { id: 'hf', term: '1/2', match: '0.5' },
    { id: 'md', term: 'Mode', match: 'Most frequent' },
    { id: 'eq', term: 'x + 2 = 5', match: 'x = 3' },
  ],
};

function scrambleWord(word: string): string {
  const letters = word.split('');
  for (let i = letters.length - 1; i > 0; i -= 1) {
    const j = (i * 3 + 1) % (i + 1);
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  const out = letters.join('');
  return out === word ? letters.reverse().join('') : out;
}

interface Props {
  isOpen: boolean;
  subjectId: SubjectId;
  language: Language;
  wordUnlocked: boolean;
  memoryUnlocked: boolean;
  onClose: () => void;
  onEarnGems: (gems: number, message: string) => void;
}

export default function HiddenIslandGameModal({
  isOpen,
  subjectId,
  language,
  wordUnlocked,
  memoryUnlocked,
  onClose,
  onEarnGems,
}: Props) {
  const sw = language === 'sw';
  const [game, setGame] = useState<HiddenGameId>(wordUnlocked ? 'word-scramble' : 'memory-match');
  const words = WORD_BANKS[subjectId] ?? WORD_BANKS.science!;
  const pairs = MEMORY_BANKS[subjectId] ?? MEMORY_BANKS.science!;

  // Word Scramble state
  const [wordIdx, setWordIdx] = useState(0);
  const [guess, setGuess] = useState('');
  const [wordStatus, setWordStatus] = useState<'idle' | 'right' | 'wrong'>('idle');
  const [wordScore, setWordScore] = useState(0);

  // Memory Match state
  const deck = useMemo(() => {
    const cards = pairs.flatMap(p => [
      { key: `${p.id}-a`, pairId: p.id, label: p.term },
      { key: `${p.id}-b`, pairId: p.id, label: p.match },
    ]);
    // Deterministic shuffle
    return cards.sort((a, b) => a.key.localeCompare(b.key)).map((_, i, arr) => arr[(i * 5 + 3) % arr.length]);
  }, [pairs]);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);

  if (!isOpen) return null;

  const currentWord = words[wordIdx % words.length];
  const scrambled = scrambleWord(currentWord.word);

  function checkWord() {
    if (guess.trim().toUpperCase() === currentWord.word) {
      setWordStatus('right');
      const nextScore = wordScore + 1;
      setWordScore(nextScore);
      onEarnGems(5, sw ? `Sahihi! Umepata Vito +5!` : `Unscrambled ${currentWord.word}! +5 Gems!`);
    } else {
      setWordStatus('wrong');
    }
  }

  function nextWord() {
    setWordIdx(i => (i + 1) % words.length);
    setGuess('');
    setWordStatus('idle');
  }

  function flipCard(idx: number) {
    const card = deck[idx];
    if (flipped.length >= 2 || flipped.includes(idx) || matchedIds.includes(card.pairId)) return;
    const nextFlipped = [...flipped, idx];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves(m => m + 1);
      const [a, b] = nextFlipped.map(i => deck[i]);
      if (a.pairId === b.pairId) {
        const nextMatched = [...matchedIds, a.pairId];
        setMatchedIds(nextMatched);
        setFlipped([]);
        if (nextMatched.length === pairs.length) {
          onEarnGems(10, sw ? 'Hongera! Kisiwa cha Kumbukumbu kimekamilika (+10 Vito)!' : 'Memory Island cleared! +10 Gems!');
        }
      } else {
        window.setTimeout(() => setFlipped([]), 650);
      }
    }
  }

  function resetMemory() {
    setFlipped([]);
    setMatchedIds([]);
    setMoves(0);
  }

  return (
    <div className="modal-backdrop lesson-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="lesson-modal lesson-modal-clean hidden-island-modal" role="dialog" aria-modal="true" aria-label="Hidden Islands">
        <div className="lesson-clean-header">
          <div className="lesson-clean-title-wrap">
            <span className="lesson-clean-emoji" aria-hidden="true">🏝️</span>
            <div>
              <span className="lesson-clean-eyebrow">{sw ? 'VISIWA VILIVYOFICHWA' : 'HIDDEN BONUS ISLANDS'}</span>
              <h2>{sw ? 'Michezo ya Kisiwani' : 'Mini-Game Archipelago'}</h2>
            </div>
          </div>
          <button type="button" className="modal-close lesson-clean-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="register-tabs">
          <button
            type="button"
            className={game === 'word-scramble' ? 'active' : ''}
            onClick={() => setGame('word-scramble')}
          >
            {wordUnlocked ? '🔤' : <Lock size={13} />} {sw ? 'Fumbo la Maneno' : 'Word Puzzle'}
          </button>
          <button
            type="button"
            className={game === 'memory-match' ? 'active' : ''}
            onClick={() => setGame('memory-match')}
          >
            {memoryUnlocked ? '🃏' : <Lock size={13} />} {sw ? 'Kumbukumbu' : 'Memory Match'}
          </button>
        </div>

        {game === 'word-scramble' ? (
          !wordUnlocked ? (
            <div className="hidden-lock-box">
              <Lock size={28} />
              <p>{sw ? 'Kamilisha Lango la Njia (Trail Gate) kufungua kisiwa hiki!' : 'Clear Trail Gate on the island to unlock Word Puzzle Island!'}</p>
            </div>
          ) : (
            <div className="word-game-box">
              <div className="word-scramble-tiles" aria-label={`Scrambled word: ${scrambled}`}>
                {scrambled.split('').map((ch, i) => (
                  <span key={`${ch}-${i}`}>{ch}</span>
                ))}
              </div>
              <p className="word-clue">💡 {sw ? currentWord.clueSw : currentWord.clue}</p>
              <div className="short-problem-row">
                <input
                  type="text"
                  value={guess}
                  disabled={wordStatus === 'right'}
                  onChange={e => { setGuess(e.target.value.toUpperCase()); if (wordStatus === 'wrong') setWordStatus('idle'); }}
                  placeholder={sw ? 'Andika neno sahihi…' : 'Type the unscrambled word…'}
                />
                {wordStatus === 'right' ? (
                  <button type="button" className="primary-button" onClick={nextWord}>
                    {sw ? 'Neno Lijalo' : 'Next Word'}
                  </button>
                ) : (
                  <button type="button" className="primary-button" disabled={!guess.trim()} onClick={checkWord}>
                    {sw ? 'Hakiki' : 'Check'}
                  </button>
                )}
              </div>
              {wordStatus === 'wrong' && <div className="feedback wrong">{sw ? 'Jaribu tena! Angalia herufi na dokezo.' : 'Close! Check the letters and clue.'}</div>}
              {wordStatus === 'right' && (
                <div className="feedback right">
                  <Sparkles size={15} /> {sw ? `Vizuri! ${currentWord.word} (+5 Vito)` : `Awesome! ${currentWord.word} (+5 Gems)`}
                </div>
              )}
              <small className="hidden-score-note"><Gem size={13} /> {sw ? `Alama: ${wordScore}` : `Solved: ${wordScore}`}</small>
            </div>
          )
        ) : !memoryUnlocked ? (
          <div className="hidden-lock-box">
            <Lock size={28} />
            <p>{sw ? 'Kamilisha Magofu ya Fumbo (Puzzle Ruins) kufungua kisiwa hiki!' : 'Clear Puzzle Ruins on the island to unlock Memory Match Island!'}</p>
          </div>
        ) : (
          <div className="memory-game-box">
            <div className="memory-head">
              <span>{sw ? `Hatua: ${moves}` : `Moves: ${moves}`}</span>
              <span>{matchedIds.length}/{pairs.length} {sw ? 'jozi' : 'pairs'}</span>
              <button type="button" className="puzzle-reset-btn" onClick={resetMemory}>
                <RotateCcw size={13} /> {sw ? 'Anza upya' : 'Reset'}
              </button>
            </div>
            <div className="memory-grid">
              {deck.map((card, idx) => {
                const isUp = flipped.includes(idx) || matchedIds.includes(card.pairId);
                const isDone = matchedIds.includes(card.pairId);
                return (
                  <button
                    key={card.key}
                    type="button"
                    className={`memory-card ${isUp ? 'is-up' : ''} ${isDone ? 'is-done' : ''}`}
                    onClick={() => flipCard(idx)}
                  >
                    {isUp ? (
                      <>
                        <span>{card.label}</span>
                        {isDone && <Check size={14} strokeWidth={3} />}
                      </>
                    ) : (
                      <span>?</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
