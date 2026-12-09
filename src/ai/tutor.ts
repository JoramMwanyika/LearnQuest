import type { CurriculumQuestion, Island, Language } from '../types';

/**
 * Offline Kito companion tutor: retrieves curriculum-aligned hints and concept explanations.
 * Works fully offline in English and Kiswahili without paid API calls.
 */
export function getOfflineHint(island: Island, language: Language = 'en') {
  if (language === 'sw') {
    return `Dokezo la Kito: ${island.explanation} Fikiria kuhusu wazo kuu la somo kabla ya kuchagua jibu.`;
  }
  return `Kito's hint: ${island.explanation} Think about the main idea, then try the question again.`;
}

export function getQuestionTutorHint(
  question: CurriculumQuestion,
  language: Language = 'en',
  attemptNumber = 1
): string {
  const hint = language === 'sw' ? (question.hintSw ?? question.hint) : question.hint;
  const explanation = language === 'sw' ? (question.explanationSw ?? question.explanation) : question.explanation;

  if (language === 'sw') {
    return attemptNumber >= 2
      ? `Kito anakusaidia (${question.difficultyLabel}): ${hint} Kidokezo cha ziada: ${explanation.split('.')[0]}.`
      : `Kito anasema: ${hint}`;
  }
  return attemptNumber >= 2
    ? `Kito's deep tip (${question.difficultyLabel}): ${hint} Remember: ${explanation.split('.')[0]}.`
    : `Kito says: ${hint}`;
}
