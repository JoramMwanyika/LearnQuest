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
  // en-KE is not consistently recognized by mobile browser speech engines.
  return lang === 'sw' ? 'sw-KE' : 'en-US';
}

/**
 * Picks the best available SpeechSynthesisVoice for the selected language.
 * For Kiswahili (`sw`), only return a voice identified as Swahili. SpeechSynthesis
 * voices are supplied by the current browser/OS, so the same logic works on laptops,
 * phones, and installed PWAs.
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
      null
    );
  }

  const englishVoices = voices.filter(v => /^en([_-]|$)/i.test(v.lang.trim()));
  const preferred = [/en-ke/i, /en-gb/i, /en-us/i, /google uk english female/i, /samantha/i, /aria/i, /jenny/i, /natural/i];
  for (const pattern of preferred) {
    const match = englishVoices.find(v => pattern.test(v.lang.replace('_', '-')) || pattern.test(v.name));
    if (match) return match;
  }
  return englishVoices[0] ?? null;
}

/**
 * Configures a SpeechSynthesisUtterance with the proper locale, accent voice,
 * and natural speaking rate for either English or Kiswahili.
 */
export function applyVoiceToUtterance(
  utterance: SpeechSynthesisUtterance,
  lang: Language,
  options?: { rate?: number; pitch?: number }
): boolean {
  const chosenVoice = pickNaturalVoice(lang);
  // Preserve the previous English speech locale; recognition uses en-US above
  // because mobile speech recognizers commonly reject en-KE.
  const targetLocale = lang === 'sw' ? 'sw-KE' : 'en-KE';

  const isSwVoice = chosenVoice
    ? chosenVoice.lang.toLowerCase().replace('_', '-').startsWith('sw') ||
      /swahili|kiswahili/i.test(chosenVoice.name)
    : false;

  // A locale tag cannot make another language voice speak the requested
  // language. Never let the browser silently choose its default voice.
  if (lang === 'sw' && !isSwVoice) return false;
  const isEnglishVoice = chosenVoice ? /^en([_-]|$)/i.test(chosenVoice.lang.trim()) : false;
  if (lang === 'en' && !isEnglishVoice) return false;

  if (chosenVoice) {
    utterance.voice = chosenVoice;
    utterance.lang = chosenVoice.lang;
  } else {
    utterance.lang = targetLocale;
  }

  if (options?.rate !== undefined) utterance.rate = options.rate;
  if (options?.pitch !== undefined) utterance.pitch = options.pitch;
  return true;
}
