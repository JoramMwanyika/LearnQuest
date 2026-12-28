import { ArrowRight, Check, Gem, Sparkles, Star } from 'lucide-react';
import type { CrateLoot } from '../learning/treasureQuest';
import type { Language } from '../types';

interface Props {
  islandName: string;
  loot: CrateLoot;
  effortPoints: number;
  opened: boolean;
  learnedPoints?: string[];
  nextIslandName?: string;
  language: Language;
  onOpenCrate: () => void;
  onRevise?: () => void;
  onNextIsland?: () => void;
  onDone: () => void;
}

export default function TreasureCrateCard({
  islandName,
  loot,
  effortPoints,
  opened,
  learnedPoints = [],
  nextIslandName,
  language,
  onOpenCrate,
  onRevise,
  onNextIsland,
  onDone,
}: Props) {
  const sw = language === 'sw';
  return (
    <div className={`crate-stage ${opened ? 'is-opened' : ''}`}>
      <div className="crate-icon-wrap" aria-hidden="true">
        <span className="crate-big-emoji">{opened ? '🎁' : '🧰'}</span>
        {opened && <Sparkles className="crate-sparkle" size={28} />}
      </div>

      <h3>
        {opened
          ? sw ? 'Hazina Imefunguliwa!' : 'Treasure Unlocked!'
          : sw ? `Ufunguo wa ${islandName} Umepatikana!` : `Key to ${islandName} Earned!`}
      </h3>

      {!opened ? (
        <>
          <p className="crate-sub">
            {sw
              ? 'Umekamilisha vituo vyote. Fungua sanduku kupata zawadi zako!'
              : 'You cleared every checkpoint on the trail. Open the crate to claim your rewards!'}
          </p>
          <button type="button" className="primary-button crate-open-btn" onClick={onOpenCrate}>
            <Sparkles size={18} />
            <span>{sw ? 'Fungua Sanduku' : 'Open Treasure Crate'}</span>
          </button>
        </>
      ) : (
        <>
          <div className="crate-loot-grid">
            <div className="crate-loot-pill is-xp">
              <Star size={18} fill="#ffd543" stroke="#9e5308" strokeWidth={2} />
              <strong>+{loot.xp} XP</strong>
              <small>{sw ? 'Maarifa' : 'Knowledge XP'}</small>
            </div>
            <div className="crate-loot-pill is-gems">
              <Gem size={18} fill="#c084fc" stroke="#581c87" strokeWidth={2} />
              <strong>+{loot.gems}</strong>
              <small>{sw ? 'Vito' : 'Gems'}</small>
            </div>
            <div className="crate-loot-pill is-relic">
              <span className="crate-badge-emoji">{loot.badgeEmoji}</span>
              <strong>{loot.badgeName}</strong>
              <small>{sw ? 'Tuzo' : 'Badge'}</small>
            </div>
          </div>

          {learnedPoints.length > 0 && (
            <div className="crate-learned-box">
              <strong>{sw ? 'Ulichojifunza:' : 'What you learned:'}</strong>
              <ul>
                {learnedPoints.slice(0, 3).map(pt => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </div>
          )}

          {effortPoints > 0 && (
            <div className="crate-effort-note">
              <Sparkles size={14} />{' '}
              {sw
                ? `Umepata nyota ${effortPoints} za juhudi kwa kujaribu na kurekebisha!`
                : `Bonus effort credit earned from ${effortPoints} retry star${effortPoints === 1 ? '' : 's'}!`}
            </div>
          )}

          <div className="crate-action-row">
            <button type="button" className="secondary-button" onClick={onDone}>
              <Check size={16} />
              <span>{sw ? 'Rudi Kisiwani' : 'Back to Island'}</span>
            </button>
            {onRevise && (
              <button type="button" className="secondary-button" onClick={onRevise}>
                <Sparkles size={16} />
                <span>{sw ? 'Marudio ya Kisiwa' : 'Revise Island'}</span>
              </button>
            )}
            {onNextIsland && nextIslandName && (
              <button type="button" className="primary-button" onClick={onNextIsland}>
                <span>{sw ? `Kisiwa Kijacho: ${nextIslandName}` : `Next: ${nextIslandName}`}</span>
                <ArrowRight size={17} />
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
