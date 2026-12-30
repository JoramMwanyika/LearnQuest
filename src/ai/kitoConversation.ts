import type { CurriculumQuestion, Island, Language, SubjectId } from '../types';
import { askKitoBedrock } from '../cloud/kitoClient';
import {
  tryAnswerDateOrTime,
  tryFetchWikipediaKnowledge,
  trySolveMathQuestion,
} from './kitoKnowledge';

export type VoiceTurnState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'paused';
export type PauseSensitivity = 'relaxed' | 'natural' | 'snappy';

export interface KitoMessage {
  id: string;
  role: 'user' | 'kito';
  text: string;
  timestamp: number;
  interrupted?: boolean;
  source?: 'ai-live' | 'offline';
}

export interface ActiveActivityContext {
  id: string;
  kind: 'mcq' | 'order' | 'match' | 'short-problem';
  topic: string;
  topicSw?: string;
  prompt: string;
  options?: string[];
  correctAnswer?: number;
  hint: string;
  explanation: string;
  orderSteps?: string[];
  matchPairs?: Array<{ left: string; right: string }>;
  acceptedAnswers?: string[];
  wrongOptionFeedback?: Record<number, { explanation: string; explanationSw: string }>;
  wrongAttemptsOnStep?: number;
  lastWrongOptionIndex?: number | null;
}

export interface KitoTutorContext {
  subjectId: SubjectId;
  subjectName: string;
  island: Island;
  grade: number;
  language: Language;
  playMode?: 'sailing' | 'island' | 'lesson';
  activeQuestion?: CurriculumQuestion | null;
  activeActivity?: ActiveActivityContext | null;
  lessonObjective?: string;
  vocabulary?: string[];
  playerName?: string;
}

export interface KitoReply {
  text: string;
  chunks: SpeechChunk[];
  source: 'ai-live' | 'offline';
  shouldStayPaused?: boolean;
}

export interface SpeechChunk {
  text: string;
  pauseAfterMs: number;
  rateOffset?: number;
}

// Comfortable, human-like end-of-turn silence waits so learners aren't cut off mid-thought.
const PAUSE_BASE_MS: Record<PauseSensitivity, { complete: number; normal: number; thinking: number }> = {
  snappy: { complete: 1100, normal: 1650, thinking: 2500 },
  natural: { complete: 1550, normal: 2250, thinking: 3400 },
  relaxed: { complete: 2150, normal: 3100, thinking: 4400 },
};

const THINKING_TAIL_WORDS = new Set([
  'um', 'uh', 'er', 'ah', 'hmm', 'hm', 'like', 'so', 'and', 'but', 'or', 'because',
  'well', 'wait', 'actually', 'maybe', 'if', 'when', 'the', 'a', 'an', 'to', 'of',
  'in', 'is', 'are', 'that', 'which', 'about', 'for', 'with', 'just', 'then', 'also',
  // Kiswahili thinking fillers / connectors
  'yaani', 'halafu', 'kwa', 'sababu', 'lakini', 'na', 'au', 'kama', 'kwamba', 'basi', 'sijui', 'labda',
]);

const QUICK_COMPLETE_PHRASES = new Set([
  'yes', 'yeah', 'yep', 'no', 'nope', 'okay', 'ok', 'sure', 'got it', 'i see',
  'thanks', 'thank you', 'go on', 'continue', 'next', 'stop', 'wait', 'hold on',
  'pause', 'repeat', 'again', 'hint', 'help', 'hi', 'hello', 'hey', 'why', 'how',
  'ndio', 'ndiyo', 'hapana', 'sawa', 'asante', 'endelea', 'subiri', 'acha', 'hujambo', 'mambo',
]);

/**
 * Estimates how long Kito should wait in silence before treating the student's
 * utterance as a completed conversational turn.
 */
export function estimateEndOfTurnPauseMs(transcript: string, sensitivity: PauseSensitivity): number {
  const presets = PAUSE_BASE_MS[sensitivity];
  const cleaned = transcript.trim();
  if (!cleaned) return presets.normal;

  const lower = cleaned.toLowerCase().replace(/[.,!?]+$/g, '').trim();
  if (QUICK_COMPLETE_PHRASES.has(lower)) {
    return presets.complete;
  }

  if (/[?!]$/.test(cleaned)) {
    return presets.complete;
  }

  const words = lower.split(/\s+/).filter(Boolean);
  const lastWord = words[words.length - 1] ?? '';

  if (/(\.\.\.|…|-)$/.test(cleaned) || THINKING_TAIL_WORDS.has(lastWord)) {
    return presets.thinking;
  }

  if (words.length <= 2) {
    return presets.thinking;
  }

  return presets.normal;
}

/**
 * Prepares Kito's reply for natural browser TTS playback.
 * Keeps short conversational replies as a single smooth utterance so the browser's
 * own prosody handles commas and periods naturally without awkward stop/start gaps.
 */
export function splitIntoSpeechChunks(text: string): SpeechChunk[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];

  if (normalized.length <= 260) {
    return [{ text: normalized, pauseAfterMs: 0, rateOffset: 0 }];
  }

  const sentences = normalized.match(/[^.!?…]+[.!?…]*|.+$/g) ?? [normalized];
  const chunks: SpeechChunk[] = [];
  let buffer = '';

  for (const raw of sentences) {
    const s = raw.trim();
    if (!s) continue;
    if (!buffer) {
      buffer = s;
    } else if (buffer.length + s.length + 1 <= 240) {
      buffer = `${buffer} ${s}`;
    } else {
      chunks.push({ text: buffer, pauseAfterMs: 140, rateOffset: 0 });
      buffer = s;
    }
  }
  if (buffer) chunks.push({ text: buffer, pauseAfterMs: 0, rateOffset: 0 });
  return chunks;
}

function pickFresh(candidates: string[], recentKitoTexts: string[]): string {
  const recentSet = new Set(recentKitoTexts.slice(-4).map(t => t.toLowerCase()));
  const fresh = candidates.filter(c => !recentSet.has(c.toLowerCase()));
  const pool = fresh.length > 0 ? fresh : candidates;
  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * Detects whether a user explicitly asked Kito to pause/stop/wait.
 */
export function isStopOrPauseCommand(text: string): boolean {
  const clean = text.toLowerCase().trim();
  if (!clean) return false;
  const wordCount = clean.split(/\s+/).length;
  if (wordCount > 6) return false;
  return /^(stop|pause|hold on|wait|wait a second|wait a sec|hang on|be quiet|quiet|shh|shut up|acha|subiri|nyamaza|tulia)\b/i.test(clean);
}

function extractKeyTerms(text: string): string[] {
  const stopWords = new Set([
    'about', 'above', 'after', 'again', 'always', 'because', 'before', 'being', 'between',
    'could', 'different', 'does', 'doing', 'each', 'every', 'from', 'have', 'here', 'into',
    'just', 'like', 'make', 'more', 'most', 'need', 'needs', 'only', 'other', 'over',
    'should', 'some', 'such', 'than', 'that', 'their', 'them', 'then', 'there', 'these',
    'they', 'thing', 'things', 'think', 'this', 'through', 'very', 'want', 'were', 'what',
    'when', 'where', 'which', 'while', 'will', 'with', 'would', 'your',
  ]);
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length >= 4 && !stopWords.has(w));
}

function countOverlap(userText: string, targetText: string): number {
  const userTerms = new Set(extractKeyTerms(userText));
  const targetTerms = extractKeyTerms(targetText);
  let hits = 0;
  for (const term of targetTerms) {
    if (userTerms.has(term)) hits += 1;
  }
  return hits;
}

function makeReply(text: string, shouldStayPaused = false): KitoReply {
  return {
    text,
    chunks: splitIntoSpeechChunks(text),
    source: 'offline',
    shouldStayPaused,
  };
}

function shortenForSpeech(text: string, maxLen = 110): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen).replace(/\s+\S*$/, '').trim();
  return `${cut}…`;
}

function getCurrentQuestionPrompt(ctx: KitoTutorContext): string | null {
  if (ctx.activeActivity?.prompt?.trim()) return ctx.activeActivity.prompt.trim();
  if (ctx.activeQuestion?.questionText?.trim()) return ctx.activeQuestion.questionText.trim();
  return null;
}

function getCurrentTopicLabel(ctx: KitoTutorContext): string {
  const sw = ctx.language === 'sw';
  if (ctx.activeActivity) {
    return (sw ? ctx.activeActivity.topicSw : undefined) || ctx.activeActivity.topic || ctx.island.lessonTitle;
  }
  return ctx.island.lessonTitle;
}

function getAnswerStringsToAvoid(ctx: KitoTutorContext): string[] {
  const out: string[] = [];
  const act = ctx.activeActivity;
  if (act) {
    if (act.kind === 'mcq' && typeof act.correctAnswer === 'number' && act.options?.[act.correctAnswer]) {
      out.push(act.options[act.correctAnswer].trim());
    }
    if (act.kind === 'short-problem' && act.acceptedAnswers?.length) {
      out.push(...act.acceptedAnswers.map(a => a.trim()));
    }
  } else if (ctx.activeQuestion?.options?.[ctx.activeQuestion.correctAnswer]) {
    out.push(ctx.activeQuestion.options[ctx.activeQuestion.correctAnswer].trim());
  }
  return out.filter(s => s.length >= 2);
}

function containsDirectAnswer(text: string, answers: string[]): boolean {
  const lower = text.toLowerCase();
  return answers.some(ans => {
    const escaped = ans.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`).test(lower);
  });
}

function buildVariedSocraticHint(params: {
  ctx: KitoTutorContext;
  coreHint: string;
  kitoHistory: string[];
  lead: string;
  askedForAnswer?: boolean;
}): string {
  const { ctx, coreHint, kitoHistory, lead, askedForAnswer = false } = params;
  const sw = ctx.language === 'sw';
  const act = ctx.activeActivity;
  const promptText = getCurrentQuestionPrompt(ctx);
  const shortPrompt = promptText ? shortenForSpeech(promptText, 95) : '';
  const topic = getCurrentTopicLabel(ctx);
  const avoidAnswers = getAnswerStringsToAvoid(ctx);
  const safeHint = !containsDirectAnswer(coreHint, avoidAnswers) ? coreHint : (
    sw
      ? `Angalia namba na maneno muhimu kwenye swali la ${topic}, kisha chagua hatua ya kwanza.`
      : `Look closely at the key numbers and wording in this ${topic} question, and pick the first step.`
  );

  const candidates: string[] = [];

  if (askedForAnswer) {
    candidates.push(
      sw
        ? `${lead}Siwezi kukupa jibu moja kwa moja, lakini tutalifikia pamoja! Anza na dokezo hili: ${safeHint} Unafikiri hatua ya kwanza ni ipi?`
        : `${lead}I won't spoil the answer, but we can crack it together! Start with this clue: ${safeHint} What do you think the first step is?`
    );
  }

  // Angle 1: Specific question hint with varied Socratic framing
  candidates.push(
    sw
      ? `${lead}Kwa swali hili la ${topic}, jaribu kuangalia hapa: ${safeHint} Hiyo inakuelekeza kwenye wazo gani?`
      : `${lead}For this ${topic} question, focus on this clue: ${safeHint} Where does that point you?`
  );

  // Angle 2: Misconception watch-out if the learner already picked a wrong option
  if (act?.wrongOptionFeedback && typeof act.lastWrongOptionIndex === 'number') {
    const fb = act.wrongOptionFeedback[act.lastWrongOptionIndex];
    const fbText = fb ? (sw ? fb.explanationSw : fb.explanation) : '';
    if (fbText && !containsDirectAnswer(fbText, avoidAnswers)) {
      candidates.push(
        sw
          ? `${lead}Uko karibu! Angalia mtego huu kwenye chaguo ulilojaribu: ${fbText} Jaribu tena kwa kutumia wazo hilo.`
          : `${lead}Good try! Watch out for this slip from your last choice: ${fbText} Which option avoids that trap?`
      );
    }
  }

  // Angle 3: Activity-kind coaching (order / match / short-problem / mcq)
  if (act?.kind === 'order') {
    candidates.push(
      sw
        ? `${lead}Kwenye fumbo hili la kupanga, usifikirie vyote kwa pamoja. Tafuta hatua au thamani ya KWANZA kabisa kisha linganisha inayofuata.`
        : `${lead}For this ordering puzzle, don't try to place everything at once. Just spot the VERY FIRST item or smallest value, then compare the next one.`
    );
    candidates.push(
      sw
        ? `${lead}Angalia kila kitu kimoja kimoja: kipi kinaanza au ni kidogo zaidi? Ukikipata cha kwanza, vingine vinakuwa rahisi kupanga.`
        : `${lead}Take it one step at a time: which card belongs at the start or end? Locking that one in makes the middle much easier.`
    );
  } else if (act?.kind === 'match') {
    candidates.push(
      sw
        ? `${lead}Kwenye kuoanisha, anza na jozi MOJA unayoiweka uhakika zaidi. Ukishaifunga hiyo, machaguo yanayobaki yanapungua.`
        : `${lead}On a matching puzzle, lock in the ONE pair you feel most sure about first. Every match you clear shrinks the rest of the board!`
    );
    candidates.push(
      sw
        ? `${lead}Soma upande wa kushoto mmoja mmoja, kisha tafuta upande wa kulia unaolingana na maana yake. Ungeanza na ipi?`
        : `${lead}Read one tile on the left and test which meaning on the right actually fits it. Which pair looks easiest to check first?`
    );
  } else if (act?.kind === 'short-problem') {
    candidates.push(
      sw
        ? `${lead}Kwenye swali hili la kuandika, tambua kwanza tunafanya operesheni gani — kujumlisha, kutoa, kuzidisha, au kugawanya? Kisha fanya makadirio ya haraka.`
        : `${lead}For this typed problem, first ask what operation it needs — add, subtract, multiply, or divide? Do a quick rough estimate before typing.`
    );
    candidates.push(
      sw
        ? `${lead}Andika jibu fupi tu (kama namba pekee bila maneno ya ziada). Ukifanya hatua moja moja kwenye akili yako, unapata nini?`
        : `${lead}Remember to type just the clean value when you're ready. Break the numbers into one small step first — what do you get?`
    );
  } else {
    candidates.push(
      sw
        ? `${lead}Jaribu kuondoa chaguo moja ambalo haliwezi kuwa sawa kabisa. Baada ya hapo, machaguo yanayobaki yapo karibu vipi na swali?`
        : `${lead}Try eliminating one option that definitely doesn't make sense. Between the remaining ones, which matches the question's clue?`
    );
  }

  // Angle 4: Rephrase exact question & ask for the learner's first step (no spoiler)
  if (shortPrompt) {
    candidates.push(
      sw
        ? `${lead}Tulisome tena swali letu kwa ufupi: "${shortPrompt}" Ni namba au neno lipi muhimu zaidi unaloliona hapo?`
        : `${lead}Let's zoom in on the question we're on: "${shortPrompt}" What's the most important number or clue word you spot there?`
    );
  }

  // Angle 5: Check another common mistake note (without spoiling)
  if (act?.wrongOptionFeedback) {
    const entries = Object.values(act.wrongOptionFeedback)
      .map(fb => (sw ? fb.explanationSw : fb.explanation))
      .filter(t => t && !containsDirectAnswer(t, avoidAnswers));
    if (entries.length > 0) {
      candidates.push(
        sw
          ? `${lead}Angalizo dogo la kujisaidia: ${entries[0]} Sasa jaribu kutazama swali tena kwa macho mapya.`
          : `${lead}Quick pitfall to watch for: ${entries[0]} Now look back at the question with fresh eyes!`
      );
    }
  }

  return pickFresh(candidates, kitoHistory);
}

/**
 * Creates Kito's warm, natural opening line when a voice conversation starts.
 */
export function createKitoGreeting(ctx: KitoTutorContext): KitoReply {
  const name = ctx.playerName || 'Explorer';
  const promptText = getCurrentQuestionPrompt(ctx);
  const topic = getCurrentTopicLabel(ctx);
  const shortPrompt = promptText ? shortenForSpeech(promptText, 95) : '';

  const text =
    ctx.language === 'sw'
      ? shortPrompt
        ? `Hujambo ${name}! Tuko kwenye swali la ${topic}: "${shortPrompt}" Unafikiria nini au ungependa dokezo?`
        : `Hujambo ${name}! Mimi ni Kito. Tuko ${ctx.island.name} tukigundua ${ctx.island.lessonTitle}. Ungependa tuanze na wazo gani?`
      : shortPrompt
        ? `Hey ${name}! I see we're on ${topic}: "${shortPrompt}" What are you thinking so far, or want a hint?`
        : `Hey ${name}! I'm Kito. We're on ${ctx.island.name} exploring ${ctx.island.lessonTitle}. What's on your mind?`;

  return makeReply(text);
}

function buildOfflineConversationalReply(params: {
  userText: string;
  history: KitoMessage[];
  context: KitoTutorContext;
  wasInterrupted: boolean;
  interruptedAtText?: string;
  fallbackReason?: 'offline' | 'not-signed-in' | 'rate-limited' | 'error';
}): KitoReply {
  const { userText, history, context, wasInterrupted, fallbackReason } = params;
  const clean = userText.trim();
  const lower = clean.toLowerCase();
  const sw = context.language === 'sw';
  const name = context.playerName || 'Explorer';
  const act = context.activeActivity;
  const q = context.activeQuestion;
  const island = context.island;

  const kitoHistory = history.filter(m => m.role === 'kito').map(m => m.text);
  const lastKito = kitoHistory[kitoHistory.length - 1] ?? '';
  const lastKitoLower = lastKito.toLowerCase();

  // 1. Explicit stop/pause
  if (isStopOrPauseCommand(lower)) {
    return makeReply(
      sw
        ? 'Sawa kabisa, nimetulia. Chukua muda wako — niambie tu ukiwa tayari.'
        : "Sure thing, I'll pause right here. Take your time and just speak when you're ready.",
      true
    );
  }

  const lead = wasInterrupted
    ? sw
      ? pickFresh(['Sawa, niambie — ', 'Aha, endelea — '], kitoHistory)
      : pickFresh(['Go ahead — ', 'Oh yeah, tell me — ', 'Ah, good catch — '], kitoHistory)
    : '';

  const coreExplanation = act?.explanation || (q
    ? (sw ? (q.explanationSw ?? q.explanation) : q.explanation)
    : island.explanation);

  const sentences = coreExplanation
    .split(/(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(Boolean);
  const firstSentence = sentences[0] || coreExplanation;
  const secondSentence = sentences[1] || island.lessonIntro;

  const coreHint = act?.hint || (q
    ? (sw ? (q.hintSw ?? q.hint) : q.hint)
    : firstSentence);

  const correctOptionText = act?.kind === 'mcq' && typeof act.correctAnswer === 'number'
    ? act.options?.[act.correctAnswer] ?? ''
    : q ? q.options[q.correctAnswer] ?? '' : island.options[island.answer] ?? '';
  const activePromptText = getCurrentQuestionPrompt(context);
  const hasActiveQuestion = Boolean(activePromptText);

  // 2. Casual / personal / small talk so Kito feels like a real buddy
  if (/\b(how are you|how's it going|what's up|how do you feel|habari yako|ukoje|mambo vipi)\b/.test(lower)) {
    return makeReply(
      pickFresh(
        sw
          ? [
              `${lead}Niko vizuri kabisa, asante kwa kuuliza ${name}! Nina furaha kukusaidia leo. Wewe unajisikiaje?`,
              `${lead}Mimi niko poa sana, tayari kuchunguza ${island.name} nawe! Siku yako inaendaje?`,
            ]
          : [
              `${lead}I'm doing great, thanks for asking ${name}! Pretty excited to hang out on ${island.name} with you. How's your day going?`,
              `${lead}Doing really well! Just hanging out and ready to chat through whatever you want to learn. How are you feeling about ${island.lessonTitle}?`,
            ],
        kitoHistory
      )
    );
  }

  if (/\b(who are you|what is your name|what's your name|wewe ni nani|jina lako)\b/.test(lower)) {
    return makeReply(
      sw
        ? `${lead}Mimi ni Kito, rafiki yako wa masomo hapa LearnQuest! Napenda kuzungumza, kutoa mifano rahisi, na kukusaidia kufikiri hatua kwa hatua.`
        : `${lead}I'm Kito, your study buddy here on LearnQuest. I love chatting ideas through, making tricky stuff feel simple, and figuring things out step by step with you.`
    );
  }

  if (/^(hi|hello|hey|yo|good morning|good afternoon|good evening|hujambo|habari|mambo|sasa)\b/.test(lower) && lower.split(/\s+/).length <= 5) {
    return makeReply(
      pickFresh(
        sw
          ? [
              `${lead}Hujambo ${name}! Vizuri sana kusikia sauti yako. Tungeanza na ${island.lessonTitle} au una swali lingine?`,
              `${lead}Mambo ${name}! Niko hapa kusikiliza. Unataka tuongee kuhusu nini leo?`,
            ]
          : [
              `${lead}Hey ${name}! Good to hear you. Want to talk through ${island.lessonTitle}, or is something else on your mind?`,
              `${lead}Hi! I'm all ears. What would you like to figure out together first?`,
            ],
        kitoHistory
      )
    );
  }

  // 3. Emotions / encouragement
  if (/\b(tired|bored|sleepy|stressed|nervous|scared|annoyed|frustrated|nimechoka|naboreka|naogopa)\b/.test(lower)) {
    return makeReply(
      sw
        ? `${lead}Nakuelewa kabisa, hata mimi wakati mwingine najihisi hivyo. Tuchukue hatua moja ndogo tu, bila haraka — au ungependa pumziko kidogo?`
        : `${lead}Honestly, that makes total sense. We don't have to rush anything. Want to take one tiny easy step together, or keep it super relaxed?`
    );
  }

  if (/\b(cool|awesome|nice|fun|love this|funny|interesting|wow|nzuri|poa|safii|ajabu)\b/.test(lower) && lower.split(/\s+/).length <= 7) {
    return makeReply(
      pickFresh(
        sw
          ? [
              `${lead}Ndiyo, inapendeza sana! Unapenda sehemu ipi zaidi kuhusu ${island.subtitle}?`,
              `${lead}Kabisa! Ndiyo maana napenda ${context.subjectName}. Tuendelee?`,
            ]
          : [
              `${lead}Right? That's one of the coolest parts of ${context.subjectName}. Want to dig a little deeper or try a question?`,
              `${lead}Glad you think so! Learning hits different when it actually clicks. What else are you curious about here?`,
            ],
        kitoHistory
      )
    );
  }

  // 4. Short conversational affirmations ("yes", "yeah", "sure", "go on", "tell me more")
  if (/^(yes|yeah|yep|yup|sure|ok|okay|alright|go ahead|go on|continue|tell me more|more|please|ndio|ndiyo|sawa|endelea|zaidi)\b[.!]*$/i.test(lower)) {
    // React specifically to what Kito just offered!
    if (lastKitoLower.includes('example') || lastKitoLower.includes('mfano')) {
      return makeReply(
        sw
          ? `${lead}Sawa! Hapa ${island.name}, ${island.lessonIntro} Kwa hiyo ${firstSentence.toLowerCase()} Hii inasaidia kuiona wazi?`
          : `${lead}Okay, picture this: ${island.lessonIntro} The reason it works is simple — ${secondSentence} Does that make it click a bit more?`
      );
    }
    if (lastKitoLower.includes('quiz') || lastKitoLower.includes('question') || lastKitoLower.includes('try') || lastKitoLower.includes('swali')) {
      const promptQ = q?.questionText ?? island.question;
      return makeReply(
        sw
          ? `${lead}Basi jaribu hii: ${promptQ} Niambie tu wazo lako la kwanza!`
          : `${lead}Alright, here's one for you: ${promptQ} Don't worry about being perfect — what's your first instinct?`
      );
    }
    if (lastKitoLower.includes('simple') || lastKitoLower.includes('easy') || lastKitoLower.includes('step') || lastKitoLower.includes('hatua')) {
      return makeReply(
        sw
          ? `${lead}Kwa maneno machache kabisa: ${firstSentence} Unahisi unaweza kuielezea kwa maneno yako mwenyewe?`
          : `${lead}Think of it like this: ${firstSentence} If you had to explain that to a friend in one sentence, how would you say it?`
      );
    }
    return makeReply(
      pickFresh(
        sw
          ? [
              `${lead}Vizuri! Kinachofanya ${island.lessonTitle} kueleweka ni hiki: ${firstSentence} Unataka tuone mfano wa maisha halisi?`,
              `${lead}Sawa kabisa! ${secondSentence} Unaonaje kuhusu hilo?`,
            ]
          : [
              `${lead}Awesome. So the big picture with ${island.lessonTitle} is this: ${firstSentence} Want to see how that connects to an everyday example?`,
              `${lead}Great! To build on that: ${secondSentence} Does anything about that surprise you?`,
            ],
        kitoHistory
      )
    );
  }

  // 5. Short conversational negations ("no", "nope", "not really", "nah")
  if (/^(no|nope|nah|not really|not yet|don't think so|hapana|bado|sio kweli)\b[.!]*$/i.test(lower)) {
    return makeReply(
      pickFresh(
        sw
          ? [
              `${lead}Hakuna shida hata kidogo. Tujaribu njia nyingine — ni sehemu ipi hasa inayoonekana kuwa na utata?`,
              `${lead}Sawa kabisa! Tuelekeze mawazo yetu kwingine. Ungependa dokezo fupi au mfano rahisi?`,
            ]
          : [
              `${lead}Totally fair, no pressure at all. Let's try a different angle — what part feels fuzzy right now?`,
              `${lead}No worries! Tell me what's tripping you up, or we can just talk through a quick example instead.`,
            ],
        kitoHistory
      )
    );
  }

  // 6. Gratitude / closing
  if (/\b(thanks|thank you|got it|makes sense|i understand|clear now|oh i see|asante|nimeelewa|sawa sawa)\b/.test(lower)) {
    return makeReply(
      pickFresh(
        sw
          ? [
              `${lead}Raha sana kusikia hivyo! Uko tayari kujaribu swali sasa au una swali lingine?`,
              `${lead}Safi kabisa ${name}! Kila ukihitaji kuongea tena, niko hapa.`,
            ]
          : [
              `${lead}Love to hear that! Want to take a shot at the question now, or keep chatting about it?`,
              `${lead}Awesome, glad that clicked ${name}! You've totally got this. What do you want to check next?`,
            ],
        kitoHistory
      )
    );
  }

  // 7. Follow-up "why?" / "how?" / "what do you mean?"
  if (/^(why|how|what do you mean|elaborate|tell me why|explain why|kwa nini|vipi|unamaanisha nini)\b/.test(lower)) {
    return makeReply(
      pickFresh(
        sw
          ? [
              `${lead}Swali zuri sana! Sababu ni kwamba ${secondSentence} Ndiyo maana tunahitaji kuelewa wazo hili vizuri.`,
              `${lead}Ngoja nifafanue kidogo: ${firstSentence} Ukiona picha hiyo, inaleta maana zaidi?`,
            ]
          : [
              `${lead}Good question! It comes down to this: ${secondSentence} Pretty logical once you picture it, right?`,
              `${lead}Let me unpack that a bit. ${firstSentence} Does that help explain the "why" behind it?`,
            ],
        kitoHistory
      )
    );
  }

  // 8. Repeat request
  if (/\b(repeat|say that again|what did you say|didn't hear|come again|rudia|sijasikia|polepole)\b/.test(lower)) {
    const prev = kitoHistory[kitoHistory.length - 1] ?? island.lessonIntro;
    return makeReply(
      sw ? `Hakuna shida, narudia tena: ${prev}` : `Of course! I was saying: ${prev}`
    );
  }

  // 8b. Asking which question we are currently on / read the question aloud
  if (/\b(which question|what question|what's the question|read the question|current question|swali gani|swali lipi|soma swali|tuko swali gani)\b/.test(lower)) {
    if (activePromptText) {
      const topic = getCurrentTopicLabel(context);
      const taskNote =
        act?.kind === 'order'
          ? sw ? 'Hili ni fumbo la kupanga kwa mpangilio.' : 'This is an ordering puzzle.'
          : act?.kind === 'match'
            ? sw ? 'Hili ni fumbo la kuoanisha jozi.' : 'This is a matching puzzle.'
            : act?.kind === 'short-problem'
              ? sw ? 'Hili ni swali la kuandika jibu fupi.' : 'This is a short typed problem.'
              : '';
      return makeReply(
        sw
          ? `${lead}Tuko kwenye swali la ${topic}: "${activePromptText}" ${taskNote} Ungependa dokezo la kuanza?`
          : `${lead}We're on this ${topic} question: "${activePromptText}" ${taskNote} Want a hint to get started?`
      );
    }
  }

  // 9. Stuck / confused / simpler explanation — NEVER spoil the answer while working on a question
  if (/\b(simple|simpler|easier|don't get it|don't understand|confused|stuck|lost|hard|difficult|sielewi|ngumu|rahisi|nimekwama)\b/.test(lower)) {
    if (hasActiveQuestion) {
      return makeReply(
        buildVariedSocraticHint({
          ctx: context,
          coreHint,
          kitoHistory,
          lead,
        })
      );
    }
    return makeReply(
      pickFresh(
        sw
          ? [
              `${lead}Usijali kabisa, hii si ngumu kama inavyoonekana. Kwa kifupi tu: ${firstSentence} Hiyo iko sawa kidogo?`,
              `${lead}Tuchukue polepole. Wazo kuu pekee hapa ni hili: ${coreHint} Tuangalie pamoja?`,
            ]
          : [
              `${lead}You're totally fine — let's strip away the big words. At its core, ${firstSentence.charAt(0).toLowerCase() + firstSentence.slice(1)} Does that feel a bit easier to picture?`,
              `${lead}Let's slow it way down. Just focus on this one clue: ${coreHint} Want to guess from there?`,
            ],
        kitoHistory
      )
    );
  }

  // 10. Example request
  if (/\b(example|like what|for instance|show me|real life|mfano|kwa mfano)\b/.test(lower)) {
    const vocab = context.vocabulary?.length ? context.vocabulary.slice(0, 2).join(' and ') : context.subjectName;
    return makeReply(
      sw
        ? `${lead}Fikiria hali hii hapa ${island.name}: ${island.lessonIntro} Hapo ndipo unapoona ${island.lessonTitle} ikifanya kazi.`
        : `${lead}Picture this in real life: ${island.lessonIntro} That's actually ${vocab} in action. Can you think of another place you've seen something like that?`
    );
  }

  // 11. Hint / help / answer request — Socratic, varied, never spoils the answer
  if (/\b(hint|clue|help|another hint|different hint|more help|stuck|which one|what's the answer|tell me the answer|give me the answer|dokezo|msaada|jibu|nisaidie)\b/.test(lower)) {
    const askedForAnswer = /\b(what's the answer|tell me the answer|give me the answer|which one|jibu ni lipi|nipe jibu|ni ipi)\b/.test(lower);
    return makeReply(
      buildVariedSocraticHint({
        ctx: context,
        coreHint,
        kitoHistory,
        lead,
        askedForAnswer,
      })
    );
  }

  // 12. Quiz / practice request
  if (/\b(quiz|test me|ask me|practice|niulize|mtihani|jaribu)\b/.test(lower)) {
    const promptQ = activePromptText ?? island.question;
    return makeReply(
      sw
        ? `${lead}Sawa, nikuulize hii: ${promptQ} Niambie unafikiri nini!`
        : `${lead}Ooh, I like that energy! Try this one: ${promptQ} Just talk me through your thinking.`
    );
  }

  // 13. Student guesses an option (A/B/C/D)
  const optionCount = act?.options?.length ?? q?.options.length ?? 0;
  const correctIdx = act?.correctAnswer ?? q?.correctAnswer;
  if (optionCount > 0 && typeof correctIdx === 'number') {
    const optMatch = lower.match(/\b(?:option|choice|answer|letter|is it|maybe|i think)?\s*([abcd])\b/i);
    if (optMatch && clean.length <= 28) {
      const idx = optMatch[1].toUpperCase().charCodeAt(0) - 65;
      if (idx >= 0 && idx < optionCount) {
        if (idx === correctIdx) {
          return makeReply(
            sw
              ? `${lead}Ndiyo kabisa, umepatia! Hilo ndilo wazo sahihi. Unahisi vizuri kuendelea na swali linalofuata?`
              : `${lead}Yes, nailed it! That's the right reasoning. Ready to lock it in and try the next one?`
          );
        }
        const specificFb = act?.wrongOptionFeedback?.[idx];
        const specificText = specificFb ? (sw ? specificFb.explanationSw : specificFb.explanation) : '';
        if (specificText && !containsDirectAnswer(specificText, getAnswerStringsToAvoid(context))) {
          return makeReply(
            sw
              ? `${lead}Jaribio zuri, lakini si ${optMatch[1].toUpperCase()}. ${specificText} Ungejaribu ipi nyingine?`
              : `${lead}Nice try checking ${optMatch[1].toUpperCase()}, though that's not quite it. ${specificText} Which other option looks closer?`
          );
        }
        return makeReply(
          sw
            ? `${lead}Jaribio zuri sana, lakini si ${optMatch[1].toUpperCase()} bado. ${buildVariedSocraticHint({ ctx: context, coreHint, kitoHistory, lead: '' })}`
            : `${lead}Nice try checking ${optMatch[1].toUpperCase()}, though that's not quite it. ${buildVariedSocraticHint({ ctx: context, coreHint, kitoHistory, lead: '' })}`
        );
      }
    }
  }

  // 14. Check if the learner gave a genuine reasoning attempt / explanation
  const explanationOverlap = countOverlap(clean, `${coreExplanation} ${correctOptionText}`);
  const wordCount = clean.split(/\s+/).length;
  if (explanationOverlap >= 2) {
    return makeReply(
      sw
        ? `${lead}Unafikiria vizuri sana! Umeigusa sehemu muhimu. ${firstSentence} Unakubaliana na hilo?`
        : `${lead}Ooh, you're really onto something there! I love that you brought that up. Put together with the main idea — ${firstSentence.charAt(0).toLowerCase() + firstSentence.slice(1)} — you've basically got it. Want to test it on the question?`
    );
  }

  if (explanationOverlap === 1 && wordCount >= 4) {
    return makeReply(
      sw
        ? `${lead}Uko karibu sana! Hilo ni wazo zuri. Ongeza tu hili: ${coreHint} Unaonaje sasa?`
        : `${lead}You're definitely heading in the right direction. Take that thought one step further with this clue: ${coreHint} What do you think happens then?`
    );
  }

  // 2b. Meta-questions about Kito's capabilities / what Kito can teach
  if (/\b(what can you teach|what else can you|what can you do|what do you know|help me with|apart from|other than|besides|unaweza kunifundisha|unaweza kufanya nini|unajua nini)\b/.test(lower)) {
    return makeReply(
      sw
        ? `${lead}Ninaweza kukufundisha mambo mengi sana mbali na ${island.name}! Kama vile Sayansi, Hisabati, Kiingereza, Kiswahili, Masomo ya Jamii, Kilimo, Teknolojia, Sanaa, na Afya. Pia tunaweza kufanya hesabu za haraka, kujibu maswali ya dunia nzima, au nikupe chemsha bongo. Ungependa tuchague nini?`
        : `${lead}Lots more than just ${island.name}! I can help with Maths, Science, English, Kiswahili, Social Studies, Agriculture, Pre-Tech, Creative Arts, and Health. We can also solve math problems, explore history and science facts, or just quiz each other on anything you're curious about. What sounds fun?`
    );
  }

  // 15. General question from the learner — only reference the lesson if it actually relates!
  const lessonOverlap = countOverlap(clean, `${island.lessonTitle} ${island.subtitle} ${island.lessonIntro} ${coreExplanation}`);
  if (clean.endsWith('?') || /^(what|why|how|when|where|can|could|should|is|are|do|does|je)\b/i.test(lower)) {
    if (lessonOverlap >= 1) {
      return makeReply(
        pickFresh(
          sw
            ? [
                `${lead}Hilo ni swali zuri! Kwa ${island.lessonTitle}, jibu linahusiana na hili: ${firstSentence} Hii inajibu ulichokuwa unajiuliza?`,
                `${lead}Nafurahi umeuliza. ${secondSentence} Ungependa nitoe mfano pia?`,
              ]
            : [
                `${lead}Really good question. For ${island.lessonTitle}, the key is that ${firstSentence.charAt(0).toLowerCase() + firstSentence.slice(1)} Does that answer what you were wondering?`,
                `${lead}I'm glad you asked! Think of it this way: ${secondSentence} Want to go deeper on that part?`,
              ],
          kitoHistory
        )
      );
    }
    if (fallbackReason === 'rate-limited') {
      return makeReply(
        sw
          ? `${lead}Umefikia kikomo cha mazungumzo ya mtandaoni ya Kito leo! Bado naweza kukusaidia na dokezo la swali: ${coreHint}`
          : `${lead}You've reached today's online Kito chat limit! I can still share the built-in hint for this topic: ${coreHint}`
      );
    }
    if (fallbackReason === 'error') {
      return makeReply(
        sw
          ? `${lead}Akili ya mtandaoni ya Kito inapumzika kidogo sasa hivi. Hili ndilo dokezo la kukusaidia: ${coreHint}`
          : `${lead}Kito's cloud tutor is taking a short rest right now. Here's the built-in hint to keep you going: ${coreHint}`
      );
    }
    return makeReply(
      sw
        ? `${lead}Swali zuri sana! Niko kwenye hali ya nje ya mtandao sasa hivi, kwa hiyo siwezi kujibu hilo kwa kina bado. Ingia kwenye LearnQuest Cloud ili nitumie akili yangu ya mtandaoni, au niulize kuhusu ${island.lessonTitle}, hesabu, au mada nyingine!`
        : `${lead}That's a great question! I'm running in offline mode right now, so I don't want to guess or give you a weird answer. Sign in to LearnQuest Cloud to wake up my online tutor, or ask me about ${island.lessonTitle} or a math problem!`
    );
  }

  // 16. Natural reflective fallback that echoes the learner's moment without repeating itself
  const shortEcho = clean.length <= 45 ? clean.replace(/[.!?]+$/, '') : '';
  return makeReply(
    pickFresh(
      sw
        ? [
            `${lead}Nimesikiliza${shortEcho ? ` kuhusu "${shortEcho}"` : ''}. Hapo kwenye ${island.lessonTitle}, unafikiri inahusianaje na ${island.subtitle}?`,
            `${lead}Hiyo ni pointi nzuri. Tukitaka kuiangalia kwa urahisi, tungeanzia kwenye mfano au dokezo?`,
            `${lead}Sawa kabisa! Nikupe mfano mmoja halisi, au ungependa kunieleza zaidi unachofikiria?`,
          ]
        : [
            `${lead}I hear you${shortEcho ? ` on "${shortEcho}"` : ''}. How do you think that connects to ${island.lessonTitle}?`,
            `${lead}Interesting thought! Walk me through what makes you say that — I'd love to hear your reasoning.`,
            `${lead}Gotcha. Want me to give you a quick example from ${island.name}, or do you want to keep exploring that idea?`,
          ],
      kitoHistory
    )
  );
}

/**
 * Generates Kito's next natural conversational turn.
 * Uses `VITE_AI_TUTOR_ENDPOINT` when configured and online, otherwise falls back
 * seamlessly to the built-in stateful offline conversational tutor.
 */
export async function generateKitoReply(params: {
  userText: string;
  history: KitoMessage[];
  context: KitoTutorContext;
  wasInterrupted: boolean;
  interruptedAtText?: string;
  signal?: AbortSignal;
}): Promise<KitoReply> {
  const { userText, history, context, wasInterrupted, interruptedAtText, signal } = params;
  const endpoint = import.meta.env.VITE_AI_TUTOR_ENDPOINT as string | undefined;

  // Priority 1: Amplify Gen 3 Amazon Bedrock query when signed in and deployed
  let bedrockFallbackReason: 'offline' | 'not-signed-in' | 'rate-limited' | 'error' | undefined;
  if (navigator.onLine && !isStopOrPauseCommand(userText)) {
    const { reply: bedrockReply, reason } = await askKitoBedrock({
      userText,
      history,
      context,
      wasInterrupted,
      signal,
    });
    bedrockFallbackReason = reason;
    if (bedrockReply) {
      return {
        text: bedrockReply,
        chunks: splitIntoSpeechChunks(bedrockReply),
        source: 'ai-live',
      };
    }
  } else if (!navigator.onLine) {
    bedrockFallbackReason = 'offline';
  }

  // Priority 2: Optional custom HTTP LLM endpoint (e.g. API Gateway / Function URL)
  if (endpoint && navigator.onLine && !isStopOrPauseCommand(userText)) {
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 9000);
      const onExternalAbort = () => controller.abort();
      signal?.addEventListener('abort', onExternalAbort, { once: true });

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          persona: 'Kito, a warm, natural, funny, encouraging owl study buddy for Grades 7–9 learners in LearnQuest.',
          style:
            'Sound like a real live voice conversation (like Claude voice mode): concise 1–3 sentences, warm and natural phrasing, no markdown or bullet lists, react directly to what the learner actually said, and ask at most one gentle follow-up question. If wasInterrupted is true, acknowledge naturally and pivot smoothly.',
          language: context.language,
          grade: context.grade,
          subjectId: context.subjectId,
          subjectName: context.subjectName,
          island: {
            id: context.island.id,
            name: context.island.name,
            lessonTitle: context.island.lessonTitle,
            lessonIntro: context.island.lessonIntro,
            explanation: context.island.explanation,
          },
          activeQuestion: context.activeQuestion
            ? {
                questionText: context.activeQuestion.questionText,
                options: context.activeQuestion.options,
                difficultyLabel: context.activeQuestion.difficultyLabel,
                hint: context.activeQuestion.hint,
              }
            : null,
          wasInterrupted,
          interruptedAtText,
          messages: history.slice(-12).map(m => ({
            role: m.role === 'kito' ? 'assistant' : 'user',
            content: m.text,
            interrupted: m.interrupted ?? false,
          })),
          userMessage: userText,
        }),
      });

      window.clearTimeout(timeout);
      signal?.removeEventListener('abort', onExternalAbort);

      if (response.ok) {
        const data = (await response.json()) as { reply?: string; text?: string; message?: string };
        const rawText = (data.reply ?? data.text ?? data.message ?? '').trim();
        if (rawText) {
          const cleanText = rawText.replace(/[*_`#]+/g, '').replace(/\s+/g, ' ').trim();
          return {
            text: cleanText,
            chunks: splitIntoSpeechChunks(cleanText),
            source: 'ai-live',
          };
        }
      }
    } catch {
      // Fall back cleanly to live knowledge + offline conversational Kito.
    }
  }

  // Priority 2: Built-in zero-config real-world brain (math, date/time, and live Wikipedia lookup)
  if (!isStopOrPauseCommand(userText)) {
    const mathAnswer = trySolveMathQuestion(userText, context.language);
    if (mathAnswer) {
      return {
        text: mathAnswer.text,
        chunks: splitIntoSpeechChunks(mathAnswer.text),
        source: 'ai-live',
      };
    }

    const timeAnswer = tryAnswerDateOrTime(userText, context.language);
    if (timeAnswer) {
      return {
        text: timeAnswer.text,
        chunks: splitIntoSpeechChunks(timeAnswer.text),
        source: 'ai-live',
      };
    }

    const wikiAnswer = await tryFetchWikipediaKnowledge(userText, context.language, signal);
    if (wikiAnswer) {
      return {
        text: wikiAnswer.text,
        chunks: splitIntoSpeechChunks(wikiAnswer.text),
        source: 'ai-live',
      };
    }
  }

  // Priority 3: Stateful offline curriculum-aware conversational engine
  return buildOfflineConversationalReply({
    userText,
    history,
    context,
    wasInterrupted,
    interruptedAtText,
    fallbackReason: bedrockFallbackReason,
  });
}
