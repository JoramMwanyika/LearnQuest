import { Award, Shield, Sparkles, Swords, X } from 'lucide-react';
import {
  RELIC_REGISTRY,
  SHIELD_REGISTRY,
  WEAPON_REGISTRY,
  computeWeaponDamage,
} from '../game/combat/WeaponSystem';
import type { PlayerInventoryState } from '../types';

interface Props {
  inventory: PlayerInventoryState;
  playerName?: string;
  playerLevel: number;
  playerXp: number;
  onClose: () => void;
  onEquipWeapon: (weaponId: string) => void;
  onUnlockOrUpgradeWeapon: (weaponId: string) => void;
  onUpgradeShield: () => void;
}

export default function ArmoryModal({
  inventory,
  playerName,
  playerLevel,
  playerXp,
  onClose,
  onEquipWeapon,
  onUnlockOrUpgradeWeapon,
  onUpgradeShield,
}: Props) {
  const currentShield = SHIELD_REGISTRY.find(s => s.id === inventory.equippedShieldId) ?? SHIELD_REGISTRY[0];
  const shieldCost = currentShield.upgradeCostGems + (inventory.shieldLevel - 1) * 15;

  return (
    <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="cloud-modal rpg-modal">
        <button className="modal-close" onClick={onClose} aria-label="Close Armory"><X /></button>
        <div className="eyebrow"><Swords size={15} /> EXPLORER ARMORY & PACK</div>
        <h2>{playerName ? `${playerName}'s` : "Explorer's"} Adventure Gear</h2>
        <p>Equip weapons, upgrade your Wisdom Shield with Gems, and inspect Relics won from Dungeon Masters.</p>

        <div className="inventory-grid">
          <div className="inv-slot"><span>💎</span><b>{inventory.gems}</b><small>Available Gems</small></div>
          <div className="inv-slot"><span>⭐</span><b>{inventory.stars}</b><small>Battle Stars</small></div>
          <div className="inv-slot"><span>⚡</span><b>Lv.{playerLevel}</b><small>{playerXp} XP</small></div>
          <div className="inv-slot"><span>🏅</span><b>{inventory.earnedBadges.length}</b><small>Island Badges</small></div>
        </div>

        <h3 className="rpg-section-title"><Swords size={16} /> Weapons Registry</h3>
        <div className="armory-list">
          {WEAPON_REGISTRY.map(w => {
            const owned = inventory.ownedWeaponIds.includes(w.id);
            const equipped = inventory.equippedWeaponId === w.id;
            const wLevel = inventory.weaponLevels[w.id] ?? 1;
            const dmg = computeWeaponDamage(w, wLevel, false);
            const cost = owned ? w.upgradeCostGems + (wLevel - 1) * 15 : w.unlockCostGems;
            const canAfford = inventory.gems >= cost;
            const meetsLevel = playerLevel >= w.requiredLevel;

            return (
              <div key={w.id} className={`armory-item ${equipped ? 'is-equipped' : ''}`}>
                <div className="armory-item-main">
                  <div className="armory-badge" style={{ background: w.colorHex }}>
                    {w.kind === 'staff' ? '🪄' : w.kind === 'bow' ? '🏹' : w.kind === 'hammer' ? '🔨' : '⚔️'}
                  </div>
                  <div>
                    <strong>{w.name} {owned ? `(Lv.${wLevel})` : ''}</strong>
                    <small>{w.description}</small>
                    <div className="armory-meta">
                      <span>ATK {dmg}</span>
                      <span>CRIT +{w.critBonus}</span>
                      <span>Burst: {w.specialName}</span>
                    </div>
                  </div>
                </div>
                <div className="armory-actions">
                  {owned ? (
                    <>
                      <button
                        type="button"
                        className="rpg-mini-btn equip"
                        disabled={equipped}
                        onClick={() => onEquipWeapon(w.id)}
                      >
                        {equipped ? 'Equipped' : 'Equip'}
                      </button>
                      <button
                        type="button"
                        className="rpg-mini-btn upgrade"
                        disabled={!canAfford || wLevel >= 5}
                        onClick={() => onUnlockOrUpgradeWeapon(w.id)}
                      >
                        {wLevel >= 5 ? 'Max Lv' : `Upgrade (${cost}💎)`}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="rpg-mini-btn unlock"
                      disabled={!canAfford || !meetsLevel}
                      onClick={() => onUnlockOrUpgradeWeapon(w.id)}
                    >
                      {!meetsLevel ? `Req Lv.${w.requiredLevel}` : `Unlock (${cost}💎)`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <h3 className="rpg-section-title"><Shield size={16} /> Wisdom Shield</h3>
        <div className="armory-item is-equipped">
          <div className="armory-item-main">
            <div className="armory-badge" style={{ background: '#0284c7' }}>🛡️</div>
            <div>
              <strong>{currentShield.name} (Lv.{inventory.shieldLevel})</strong>
              <small>{currentShield.description} Absorbs {Math.min(85, currentShield.reductionPct + (inventory.shieldLevel - 1) * 5)}% damage.</small>
            </div>
          </div>
          <button
            type="button"
            className="rpg-mini-btn upgrade"
            disabled={inventory.gems < shieldCost || inventory.shieldLevel >= 5}
            onClick={onUpgradeShield}
          >
            {inventory.shieldLevel >= 5 ? 'Max Lv' : `Upgrade (${shieldCost}💎)`}
          </button>
        </div>

        <h3 className="rpg-section-title"><Sparkles size={16} /> Relics & Achievements</h3>
        <div className="relics-row">
          {inventory.ownedRelicIds.length === 0 ? (
            <span className="muted-note">Defeat any island Dungeon Master to claim their Relic!</span>
          ) : (
            inventory.ownedRelicIds.map(id => {
              const r = RELIC_REGISTRY.find(x => x.id === id);
              return r ? (
                <div key={id} className="relic-pill">
                  <Sparkles size={14} /> <b>{r.name}</b> <small>+{r.bonusAttack} ATK</small>
                </div>
              ) : null;
            })
          )}
          {inventory.achievements.map(ach => (
            <div key={ach} className="relic-pill ach">
              <Award size={14} /> <span>{ach}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
