import type { Language } from '../types';

export interface KnowledgeAnswer {
  text: string;
  source: 'knowledge';
}

const NUMBER_WORDS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100,
};

function normalizeMathSpeech(raw: string): string {
  let s = raw.toLowerCase().trim();
  // Replace simple number words with digits
  s = s.replace(
    /\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\b/g,
    match => String(NUMBER_WORDS[match] ?? match)
  );
  s = s
    .replace(/\bmultiplied by\b|\btimes\b/g, '*')
    .replace(/\bdivided by\b|\bover\b/g, '/')
    .replace(/\bplus\b|\badd\b/g, '+')
    .replace(/\bminus\b|\bsubtract\b/g, '-')
    .replace(/\bsquared\b/g, '^2')
    .replace(/\bcubed\b/g, '^3')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-');
  return s;
}

function formatNum(n: number): string {
  if (!Number.isFinite(n)) return '';
  if (Math.abs(n - Math.round(n)) < 1e-9) return String(Math.round(n));
  return Number(n.toFixed(4)).toString();
}

/**
 * Safely answers spoken or typed arithmetic questions without using eval.
 */
export function trySolveMathQuestion(raw: string, language: Language): KnowledgeAnswer | null {
  const sw = language === 'sw';
  const s = normalizeMathSpeech(raw);

  // Percentage: "20% of 150" / "15 percent of 80"
  const pctMatch = s.match(/(\d+(?:\.\d+)?)\s*(?:%|percent)\s*(?:of|ya)\s*(\d+(?:\.\d+)?)/i);
  if (pctMatch) {
    const pct = Number(pctMatch[1]);
    const base = Number(pctMatch[2]);
    const result = (pct / 100) * base;
    if (Number.isFinite(result)) {
      return {
        source: 'knowledge',
        text: sw
          ? `${pct}% ya ${base} ni ${formatNum(result)}. Unapata hivyo kwa kuzidisha ${pct} gawanya kwa 100 na ${base}.`
          : `${pct}% of ${base} is ${formatNum(result)}. You just multiply ${base} by ${pct / 100}.`,
      };
    }
  }

  // Square root: "square root of 144" / "sqrt 144"
  const sqrtMatch = s.match(/(?:square root of|sqrt of|sqrt|mzizi wa mraba wa)\s*(\d+(?:\.\d+)?)/i);
  if (sqrtMatch) {
    const val = Number(sqrtMatch[1]);
    if (val >= 0) {
      const res = Math.sqrt(val);
      return {
        source: 'knowledge',
        text: sw
          ? `Mzizi wa mraba wa ${val} ni ${formatNum(res)}.`
          : `The square root of ${val} is ${formatNum(res)}.`,
      };
    }
  }

  // Simple power: "5 ^2" / "3 to the power of 4"
  const powMatch = s.match(/(\d+(?:\.\d+)?)\s*(?:\^|to the power of)\s*(\d+(?:\.\d+)?)/i);
  if (powMatch) {
    const base = Number(powMatch[1]);
    const exp = Number(powMatch[2]);
    if (exp <= 12) {
      const res = base ** exp;
      return {
        source: 'knowledge',
        text: sw
          ? `${base} kipeo cha ${exp} ni ${formatNum(res)}.`
          : `${base} to the power of ${exp} is ${formatNum(res)}.`,
      };
    }
  }

  // Binary arithmetic: "25 * 14", "12 + 37", "100 / 4", "50 - 18"
  const binMatch = s.match(/(?:what(?:'s| is)\s+|calculate\s+|solve\s+|ni\s+ngapi\s+)?(-?\d+(?:\.\d+)?)\s*([+\-*/x])\s*(-?\d+(?:\.\d+)?)/i);
  if (binMatch) {
    const a = Number(binMatch[1]);
    const op = binMatch[2].toLowerCase();
    const b = Number(binMatch[3]);
    let res: number;
    let wordOp: string;

    if (op === '+') {
      res = a + b;
      wordOp = sw ? 'kujumlisha' : 'plus';
    } else if (op === '-') {
      res = a - b;
      wordOp = sw ? 'kutoa' : 'minus';
    } else if (op === '*' || op === 'x') {
      res = a * b;
      wordOp = sw ? 'mara' : 'times';
    } else if (op === '/') {
      if (b === 0) {
        return {
          source: 'knowledge',
          text: sw
            ? 'Huwezi kugawanya kwa sifuri — hilo halina jibu katika hesabu!'
            : "You can't divide by zero — math doesn't allow that one!",
        };
      }
      res = a / b;
      wordOp = sw ? 'gawanya kwa' : 'divided by';
    } else {
      return null;
    }

    return {
      source: 'knowledge',
      text: sw
        ? `${a} ${wordOp} ${b} ni ${formatNum(res)}.`
        : `${a} ${wordOp} ${b} is ${formatNum(res)}.`,
    };
  }

  return null;
}

/**
 * Answers live time, day, and date questions naturally.
 */
export function tryAnswerDateOrTime(raw: string, language: Language): KnowledgeAnswer | null {
  const lower = raw.toLowerCase();
  const sw = language === 'sw';
  const now = new Date();

  if (/\b(what time is it|current time|what's the time|saa ngapi)\b/.test(lower)) {
    const timeStr = now.toLocaleTimeString(sw ? 'sw-KE' : 'en-KE', {
      hour: 'numeric',
      minute: '2-digit',
    });
    return {
      source: 'knowledge',
      text: sw ? `Sasa ni saa ${timeStr}.` : `It's ${timeStr} right now.`,
    };
  }

  if (/\b(what day is it|what is today|today's date|what date is it|tarehe ngapi|leo ni siku gani)\b/.test(lower)) {
    const dateStr = now.toLocaleDateString(sw ? 'sw-KE' : 'en-KE', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
    return {
      source: 'knowledge',
      text: sw ? `Leo ni ${dateStr}.` : `Today is ${dateStr}.`,
    };
  }

  return null;
}

/**
 * Extracts a clean encyclopedic search query from natural spoken questions.
 */
function extractTopicQuery(raw: string): string | null {
  const cleaned = raw.trim().replace(/[?.!,]+$/g, '').trim();
  if (cleaned.length < 3) return null;

  const patterns = [
    /^(?:who is|who was|who are|who invented|who discovered)\s+(.+)$/i,
    /^(?:what is|what are|what was|what were|what does)\s+(?:a |an |the )?(.+)$/i,
    /^(?:tell me about|explain|define|describe|talk about|teach me about)\s+(?:a |an |the )?(.+)$/i,
    /^(?:where is|where are)\s+(?:a |an |the )?(.+)$/i,
    /^(?:how does|how do|how did|how is)\s+(.+?)(?:\s+work|\s+happen)?$/i,
    /^(?:why is|why are|why do|why does)\s+(.+)$/i,
    /^(?:do you know|have you heard of|what do you know about)\s+(?:a |an |the )?(.+)$/i,
    /^(?:ni nini|nani ni|nieleze kuhusu|eleza kuhusu|niambie kuhusu)\s+(.+)$/i,
  ];

  for (const re of patterns) {
    const m = cleaned.match(re);
    if (m?.[1]) {
      const candidate = m[1]
        .replace(/\b(please|kito|right now|mean|actually|simply)\b/gi, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (candidate.length >= 2 && candidate.length <= 65) {
        return candidate;
      }
    }
  }

  return null;
}

function trimToSpokenSummary(extract: string): string {
  const cleaned = extract
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const sentences = cleaned.match(/[^.!?]+[.!?]+|.+$/g) ?? [cleaned];
  const firstTwo = sentences.slice(0, 2).join(' ').trim();
  if (firstTwo.length <= 260) return firstTwo;
  return sentences[0].trim();
}

export const UNSAFE_CHILD_TOPIC_RE =
  /\b(porn|pornography|erotic|explicit sex|sexual intercourse|hentai|nude|nudity|suicide|self-harm|kill yourself|how to make a bomb|cocaine|heroin|methamphetamine|drug cartel|mass shooting|gore|decapitation)\b/i;

export function isSafeForChildren(text: string): boolean {
  return !UNSAFE_CHILD_TOPIC_RE.test(text);
}

/**
 * Looks up real-world general knowledge on Wikipedia (CORS-enabled, no key needed)
 * so Kito can answer broad questions about science, history, geography, people, tech, and more.
 */
export async function tryFetchWikipediaKnowledge(
  rawUserText: string,
  language: Language,
  signal?: AbortSignal
): Promise<KnowledgeAnswer | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
  if (!isSafeForChildren(rawUserText)) return null;

  const query = extractTopicQuery(rawUserText);
  if (!query || !isSafeForChildren(query)) return null;

  // Skip generic classroom phrases that should be handled by the local lesson tutor.
  if (/^(this|that|it|this question|the answer|a hint|my answer|next|your name|you|we)\b/i.test(query)) {
    return null;
  }

  const wikiHost = language === 'sw' ? 'https://sw.wikipedia.org' : 'https://en.wikipedia.org';
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 5000);
  const onExternalAbort = () => controller.abort();
  signal?.addEventListener('abort', onExternalAbort, { once: true });

  try {
    // Step 1: Resolve best matching article title via OpenSearch
    const searchUrl = `${wikiHost}/w/api.php?action=opensearch&search=${encodeURIComponent(query)}&limit=1&namespace=0&format=json&origin=*`;
    const searchRes = await fetch(searchUrl, { signal: controller.signal });
    let title = query;

    if (searchRes.ok) {
      const searchData = (await searchRes.json()) as [string, string[]];
      if (Array.isArray(searchData?.[1]) && searchData[1][0]) {
        title = searchData[1][0];
      } else if (language === 'sw') {
        // Fallback to English Wikipedia if Kiswahili article doesn't exist
        window.clearTimeout(timeout);
        signal?.removeEventListener('abort', onExternalAbort);
        return await tryFetchWikipediaKnowledge(rawUserText, 'en', signal);
      } else {
        return null;
      }
    }

    // Step 2: Fetch clean concise summary
    const summaryUrl = `${wikiHost}/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/\s+/g, '_'))}`;
    const summaryRes = await fetch(summaryUrl, { signal: controller.signal });
    if (!summaryRes.ok) return null;

    const summary = (await summaryRes.json()) as { extract?: string; type?: string };
    if (!summary?.extract || summary.type === 'disambiguation') return null;

    const spoken = trimToSpokenSummary(summary.extract);
    if (!spoken || !isSafeForChildren(spoken)) return null;

    const followUp =
      language === 'sw'
        ? ' Ungependa tuchunguze zaidi kuhusu hilo?'
        : ' Pretty neat — want to know anything else about it?';

    return {
      source: 'knowledge',
      text: `${spoken}${followUp}`,
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeout);
    signal?.removeEventListener('abort', onExternalAbort);
  }
}
