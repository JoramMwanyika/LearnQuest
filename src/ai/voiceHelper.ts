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
 * Picks the best available SpeechSynthesisVoice for the selected language.
 * For Kiswahili (`sw`), prioritizes Kenyan Swahili (`sw-KE`), Tanzanian Swahili (`sw-TZ`),
 * any Swahili voice by tag or name, and finally East African accents (`en-KE` / `en-TZ`).
 */
export function pickNaturalVoice(lang: Language): SpeechSynthesisVoice | null {
  primeSpeechVoices();
  const voices = refreshVoices();
  if (!voices.length) return null;

  if (lang === 'sw') {
    const isSwTag = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace('_', '-').startsWith('sw');
    const isSwName = (v: SpeechSynthesisVoice) => /swahili|kiswahili/i.test(v.name);

    return (
      voices.find(v => v.lang.toLowerCase().replace('_', '-') === 'sw-ke') ??
      voices.find(v => v.lang.toLowerCase().replace('_', '-') === 'sw-tz') ??
      voices.find(v => isSwTag(v) && /natural|neural|google|enhanced|premium/i.test(v.name)) ??
      voices.find(isSwTag) ??
      voices.find(isSwName) ??
      voices.find(v => v.lang.toLowerCase().replace('_', '-') === 'en-ke') ??
      voices.find(v => v.lang.toLowerCase().replace('_', '-') === 'en-tz') ??
      null
    );
  }

  const preferred = [
    /en-ke/i,
    /google uk english female/i,
    /samantha/i,
    /aria/i,
    /jenny/i,
    /natural/i,
    /en-gb/i,
    /en-us/i,
  ];
  for (const pattern of preferred) {
    const match = voices.find(v => pattern.test(v.name) || pattern.test(v.lang.replace('_', '-')));
    if (match) return match;
  }
  return voices.find(v => v.lang.toLowerCase().startsWith('en')) ?? voices[0] ?? null;
}

/**
 * Configures a SpeechSynthesisUtterance with the proper locale, accent voice,
 * and natural speaking rate for either English or Kiswahili.
 */
export function applyVoiceToUtterance(
  utterance: SpeechSynthesisUtterance,
  lang: Language,
  options?: { rate?: number; pitch?: number }
): void {
  const chosenVoice = pickNaturalVoice(lang);
  const targetLocale = getSpeechLocale(lang);

  if (chosenVoice) {
    const isSwVoice =
      chosenVoice.lang.toLowerCase().replace('_', '-').startsWith('sw') ||
      /swahili|kiswahili/i.test(chosenVoice.name);
    utterance.voice = chosenVoice;
    utterance.lang = lang === 'sw' && !isSwVoice ? targetLocale : chosenVoice.lang;
  } else {
    utterance.lang = targetLocale;
  }

  if (options?.rate !== undefined) utterance.rate = options.rate;
  if (options?.pitch !== undefined) utterance.pitch = options.pitch;
}
