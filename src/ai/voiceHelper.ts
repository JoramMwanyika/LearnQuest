import type { Language } from '../types';

let cachedVoices: SpeechSynthesisVoice[] = [];
let listenerAttached = false;

function refreshVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const loaded = window.speechSynthesis.getVoices();
  if (loaded.length > 0) {
    cachedVoices = loaded;
  }
  return cachedVoices;
}

function normLang(lang: string): string {
  return lang.toLowerCase().replace('_', '-').trim();
}

function isEnglishVoice(v: SpeechSynthesisVoice): boolean {
  return normLang(v.lang).startsWith('en');
}

function isSwahiliVoice(v: SpeechSynthesisVoice): boolean {
  const tag = normLang(v.lang);
  return tag.startsWith('sw') || /\b(swahili|kiswahili)\b/i.test(v.name);
}

/**
 * Ensures browser voices are eagerly loaded (Chrome/Android load voices asynchronously).
 */
export function primeSpeechVoices(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  refreshVoices();
  if (!listenerAttached && typeof window.speechSynthesis.addEventListener === 'function') {
    listenerAttached = true;
    window.speechSynthesis.addEventListener('voiceschanged', () => {
      refreshVoices();
    });
  }
}

export function getSpeechLocale(lang: Language): string {
  return lang === 'sw' ? 'sw-KE' : 'en-KE';
}

/**
 * Picks strictly English or Swahili voices only (never falling back to other languages
 * such as Chinese/Japanese/Arabic voices whose names happen to include "Natural").
 */
export function pickNaturalVoice(lang: Language): SpeechSynthesisVoice | null {
  primeSpeechVoices();
  const voices = refreshVoices();
  if (!voices.length) return null;

  if (lang === 'sw') {
    const swVoices = voices.filter(isSwahiliVoice);
    const eastAfricanEn = voices.filter(v => {
      const tag = normLang(v.lang);
      return tag === 'en-ke' || tag === 'en-tz';
    });

    return (
      swVoices.find(v => normLang(v.lang) === 'sw-ke') ??
      swVoices.find(v => normLang(v.lang) === 'sw-tz') ??
      swVoices.find(v => /natural|neural|google|enhanced|premium/i.test(v.name)) ??
      swVoices[0] ??
      eastAfricanEn.find(v => normLang(v.lang) === 'en-ke') ??
      eastAfricanEn[0] ??
      null
    );
  }

  // Strictly filter to English voices BEFORE checking preferred names/qualities.
  const enVoices = voices.filter(isEnglishVoice);
  if (!enVoices.length) return null;

  const preferredPatterns = [
    /^en-ke$/i,
    /google uk english female/i,
    /samantha/i,
    /aria/i,
    /jenny/i,
    /natural/i,
    /^en-gb$/i,
    /^en-us$/i,
  ];
  for (const pattern of preferredPatterns) {
    const match = enVoices.find(v => pattern.test(v.name) || pattern.test(normLang(v.lang)));
    if (match) return match;
  }

  return enVoices[0];
}

/**
 * Configures a SpeechSynthesisUtterance with strictly English or Kiswahili voice/locale.
 * Returns `true` when an appropriate voice was found and applied, or `false` if none
 * is installed (so callers can warn the user instead of letting the browser speak in
 * an unrelated language).
 */
export function applyVoiceToUtterance(
  utterance: SpeechSynthesisUtterance,
  lang: Language,
  options?: { rate?: number; pitch?: number }
): boolean {
  const chosenVoice = pickNaturalVoice(lang);
  const targetLocale = getSpeechLocale(lang);

  if (options?.rate !== undefined) utterance.rate = options.rate;
  if (options?.pitch !== undefined) utterance.pitch = options.pitch;

  if (!chosenVoice) {
    utterance.voice = null;
    utterance.lang = targetLocale;
    return false;
  }

  utterance.voice = chosenVoice;
  utterance.lang = lang === 'sw' && !isSwahiliVoice(chosenVoice) ? targetLocale : chosenVoice.lang;
  return true;
}
