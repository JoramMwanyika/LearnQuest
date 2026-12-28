import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { ChevronLeft, ChevronRight, Lock, Star } from 'lucide-react';
import type { Language, SubjectId } from '../types';

export interface FlashDeckSubjectItem {
  id: SubjectId;
  name: string;
  sw: string;
  icon: string;
  description: string;
  swDescription: string;
  color: string;
  accent: string;
}

interface Props {
  items: FlashDeckSubjectItem[];
  selectedSubject: SubjectId;
  language: Language;
  artworkMap: Partial<Record<SubjectId, { image: string; pos: string }>>;
  fallbackImage: string;
  completedBySubject: Partial<Record<SubjectId, string[]>>;
  isAvailable: (id: SubjectId) => boolean;
  exploreLabel: string;
  comingSoonLabel: string;
  onSelect: (id: SubjectId) => void;
}

export default function SubjectFlashDeck({
  items,
  selectedSubject,
  language,
  artworkMap,
  fallbackImage,
  completedBySubject,
  isAvailable,
  exploreLabel,
  comingSoonLabel,
  onSelect,
}: Props) {
  const trackRef = useRef<HTMLElement | null>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const rafRef = useRef<number | null>(null);
  const [activeIndex, setActiveIndex] = useState(() =>
    Math.max(0, items.findIndex(i => i.id === selectedSubject))
  );

  const updateCardTransforms = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const trackRect = track.getBoundingClientRect();
    const trackCenter = trackRect.left + trackRect.width / 2;

    let closestIdx = 0;
    let closestDist = Infinity;

    cardRefs.current.forEach((card, idx) => {
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const cardCenter = rect.left + rect.width / 2;
      const stride = Math.max(180, rect.width + 18);
      const rawOffset = (cardCenter - trackCenter) / stride;
      const absOffset = Math.min(2.2, Math.abs(rawOffset));
      const clampedDir = Math.max(-1.4, Math.min(1.4, rawOffset));

      if (Math.abs(cardCenter - trackCenter) < closestDist) {
        closestDist = Math.abs(cardCenter - trackCenter);
        closestIdx = idx;
      }

      if (reduced) {
        card.style.setProperty('--fc-scale', '1');
        card.style.setProperty('--fc-lift', '0px');
        card.style.setProperty('--fc-tilt', '0deg');
        card.style.setProperty('--fc-opacity', '1');
        card.style.setProperty('--fc-z', '1');
        return;
      }

      const focus = Math.max(0, 1 - absOffset);
      const scale = 0.84 + focus * 0.22 - Math.max(0, absOffset - 1) * 0.05;
      const lift = 10 - focus * 26;
      const tilt = -clampedDir * 9.5;
      const opacity = Math.max(0.56, 1 - absOffset * 0.24);
      const z = Math.round(20 - absOffset * 8);

      card.style.setProperty('--fc-scale', scale.toFixed(3));
      card.style.setProperty('--fc-lift', `${lift.toFixed(1)}px`);
      card.style.setProperty('--fc-tilt', `${tilt.toFixed(2)}deg`);
      card.style.setProperty('--fc-opacity', opacity.toFixed(3));
      card.style.setProperty('--fc-z', String(Math.max(1, z)));
    });

    setActiveIndex(closestIdx);
  }, []);

  const scheduleUpdate = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      updateCardTransforms();
    });
  }, [updateCardTransforms]);

  const scrollToIndex = useCallback((idx: number, smooth = true) => {
    const clamped = Math.max(0, Math.min(items.length - 1, idx));
    const card = cardRefs.current[clamped];
    const track = trackRef.current;
    if (!card || !track) return;
    const targetLeft = card.offsetLeft - (track.clientWidth - card.offsetWidth) / 2;
    track.scrollTo({ left: Math.max(0, targetLeft), behavior: smooth ? 'smooth' : 'auto' });
  }, [items.length]);

  useEffect(() => {
    const initialIdx = Math.max(0, items.findIndex(i => i.id === selectedSubject));
    scrollToIndex(initialIdx, false);
    updateCardTransforms();
    const timer = window.setTimeout(updateCardTransforms, 120);
    window.addEventListener('resize', scheduleUpdate);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', scheduleUpdate);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, [items, selectedSubject, scrollToIndex, updateCardTransforms, scheduleUpdate]);

  // Allow vertical mouse wheel over the deck to flip horizontally like flash cards
  const handleWheel = useCallback((e: React.WheelEvent<HTMLElement>) => {
    const track = trackRef.current;
    if (!track) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      track.scrollBy({ left: e.deltaY * 1.15, behavior: 'auto' });
    }
  }, []);

  return (
    <div className="flash-deck-wrap">
      <button
        type="button"
        className="flash-nav-btn is-prev"
        aria-label={language === 'sw' ? 'Kadi iliyopita' : 'Previous card'}
        disabled={activeIndex <= 0}
        onClick={() => scrollToIndex(activeIndex - 1)}
      >
        <ChevronLeft size={24} strokeWidth={3} />
      </button>

      <section
        ref={trackRef}
        className="subject-islands-grid flash-deck-track"
        aria-label={language === 'sw' ? 'Masomo' : 'Subject worlds'}
        onScroll={scheduleUpdate}
        onWheel={handleWheel}
      >
        {items.map((item, idx) => {
          const art = artworkMap[item.id] ?? { image: fallbackImage, pos: 'center 42%' };
          const completedCount = (completedBySubject[item.id] ?? []).length;
          const starsEarned = Math.min(60, completedCount * 15);
          const available = isAvailable(item.id);
          const isCentered = idx === activeIndex;

          return (
            <article
              key={item.id}
              ref={el => { cardRefs.current[idx] = el; }}
              className={`subject-island-card card-${item.id} ${isCentered ? 'is-centered' : ''} ${item.id === selectedSubject ? 'is-featured' : ''} ${!available ? 'is-coming-soon' : ''}`}
              style={{ '--card-color': item.color, '--card-accent': item.accent } as CSSProperties}
              onClick={() => onSelect(item.id)}
            >
              <div className="island-ribbon-banner">
                <span>{language === 'sw' ? item.sw : item.name}</span>
              </div>

              <span className="subject-card-icon" aria-hidden="true">{item.icon}</span>

              <div className="island-art-window">
                <img src={art.image} alt={item.name} style={{ objectPosition: art.pos }} />
                {!available && (
                  <span className="coming-soon-ribbon">
                    <Lock size={12} strokeWidth={2.5} />
                    <span>{comingSoonLabel}</span>
                  </span>
                )}
              </div>

              <div className="island-card-body">
                <p className="island-card-desc">
                  {language === 'sw' ? item.swDescription : item.description}
                </p>
                <div className="island-star-row">
                  <Star size={18} fill="#ffd84b" stroke="#995605" strokeWidth={2} />
                  <span>{starsEarned} / 60</span>
                </div>
                <button
                  type="button"
                  className="explore-gold-btn"
                  onClick={e => { e.stopPropagation(); onSelect(item.id); }}
                >
                  <span>{available ? exploreLabel : comingSoonLabel}</span>
                  {available ? <ChevronRight size={17} strokeWidth={3} /> : <Lock size={15} strokeWidth={2.5} />}
                </button>
              </div>
            </article>
          );
        })}
      </section>

      <button
        type="button"
        className="flash-nav-btn is-next"
        aria-label={language === 'sw' ? 'Kadi inayofuata' : 'Next card'}
        disabled={activeIndex >= items.length - 1}
        onClick={() => scrollToIndex(activeIndex + 1)}
      >
        <ChevronRight size={24} strokeWidth={3} />
      </button>

      <div className="flash-deck-dots" role="tablist" aria-label={language === 'sw' ? 'Chagua kadi' : 'Select card'}>
        {items.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={idx === activeIndex}
            aria-label={language === 'sw' ? item.sw : item.name}
            className={`flash-dot ${idx === activeIndex ? 'is-active' : ''}`}
            onClick={() => scrollToIndex(idx)}
          />
        ))}
      </div>
    </div>
  );
}
