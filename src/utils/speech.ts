import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';

let cachedVoice: SpeechSynthesisVoice | null = null;
let defaultRate = 0.88;

export function setDefaultSpeechRate(rate: number) {
  defaultRate = rate;
}

function pickWebVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const preferred = [
    (v: SpeechSynthesisVoice) =>
      /en[-_]US/i.test(v.lang) && /female|aria|samantha|jenny|zira|google us english/i.test(v.name),
    (v: SpeechSynthesisVoice) => /en[-_]US/i.test(v.lang),
    (v: SpeechSynthesisVoice) => /^en\b/i.test(v.lang),
  ];

  for (const matcher of preferred) {
    const found = voices.find(matcher);
    if (found) return found;
  }
  return voices[0];
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  cachedVoice = pickWebVoice();
  window.speechSynthesis.onvoiceschanged = () => {
    cachedVoice = pickWebVoice();
  };
}

function stripNoiseForTTS(text: string): string {
  return text
    .replace(/[_*#]/g, ' ')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function stopSpeech(): Promise<void> {
  try {
    if (Capacitor.isNativePlatform()) {
      await TextToSpeech.stop();
    } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // ignore
  }
}

export async function speakText(text: string, customRate?: number): Promise<void> {
  const clean = stripNoiseForTTS(text);
  if (!clean) return;
  const rate = Math.max(0.5, Math.min(1.25, customRate ?? defaultRate));

  try {
    await stopSpeech();
    if (Capacitor.isNativePlatform()) {
      await TextToSpeech.speak({
        text: clean,
        lang: 'en-US',
        rate,
        pitch: 1.06,
        volume: 1.0,
        category: 'ambient',
      });
      return;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      await new Promise<void>((resolve) => {
        const utter = new SpeechSynthesisUtterance(clean);
        utter.lang = 'en-US';
        utter.rate = rate;
        utter.pitch = 1.08;
        if (!cachedVoice) cachedVoice = pickWebVoice();
        if (cachedVoice) utter.voice = cachedVoice;
        utter.onend = () => resolve();
        utter.onerror = () => resolve();
        window.speechSynthesis.speak(utter);
      });
    }
  } catch {
    // ignore TTS failures gracefully
  }
}

export async function speakWord(word: string, slow = false): Promise<void> {
  const rate = slow ? Math.max(0.58, defaultRate - 0.24) : defaultRate;
  await speakText(word, rate);
}

const PHONEME_SPEECH_MAP: Record<string, string> = {
  sh: 'shh',
  ch: 'chuh',
  th: 'thh',
  wh: 'wuh',
  fl: 'fluh',
  sn: 'snuh',
  st: 'stuh',
  tr: 'truh',
  gr: 'gruh',
  br: 'bruh',
  cl: 'cluh',
  ee: 'ee',
  ea: 'ee',
  oo: 'ooh',
  ai: 'ay',
  oa: 'oh',
  ow: 'ow',
  a_e: 'ay',
  i_e: 'eye',
  o_e: 'oh',
  u_e: 'yoo',
  e: 'eh',
  a: 'ah',
  i: 'ih',
  o: 'awe',
  u: 'uh',
  f: 'fuh',
  b: 'buh',
  c: 'kuh',
  d: 'duh',
  g: 'guh',
  h: 'huh',
  j: 'juh',
  k: 'kuh',
  l: 'luh',
  m: 'muh',
  n: 'nuh',
  p: 'puh',
  q: 'kwuh',
  r: 'ruh',
  s: 'sss',
  t: 'tuh',
  v: 'vuh',
  w: 'wuh',
  x: 'ks',
  y: 'yuh',
  z: 'zzz',
};

export async function speakPhonicsSound(phoneme: string): Promise<void> {
  const key = phoneme.toLowerCase();
  const cue = PHONEME_SPEECH_MAP[key] ?? phoneme;
  await speakText(cue, 0.78);
}

export function cleanWordForSpeech(token: string): string {
  return token.replace(/^[^\p{L}\p{N}'’]+|[^\p{L}\p{N}'’]+$/gu, '');
}

// =============================================
// Duolingo-Style Speech Recognition & Scoring
// =============================================
interface BrowserSpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}
interface BrowserSpeechRecognitionResult {
  readonly length: number;
  [index: number]: BrowserSpeechRecognitionAlternative;
}
interface BrowserSpeechRecognitionEvent {
  results: {
    readonly length: number;
    [index: number]: BrowserSpeechRecognitionResult;
  };
}
interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((ev: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

function getSpeechRecognitionCtor(): (new () => BrowserSpeechRecognition) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export async function listenEnglishOnce(
  timeoutMs = 6500
): Promise<{ ok: true; transcripts: string[] } | { ok: false; error: 'not-supported' | 'not-allowed' | 'no-speech' | 'aborted' }> {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) return { ok: false, error: 'not-supported' };

  await stopSpeech();

  return new Promise((resolve) => {
    let settled = false;
    const rec = new Ctor();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 4;
    rec.continuous = false;

    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        try {
          rec.stop();
        } catch {
          // ignore
        }
        resolve({ ok: false, error: 'no-speech' });
      }
    }, timeoutMs);

    rec.onresult = (ev) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      const list: string[] = [];
      for (let i = 0; i < ev.results.length; i++) {
        const res = ev.results[i];
        for (let j = 0; j < res.length; j++) {
          const t = res[j]?.transcript?.trim();
          if (t) list.push(t);
        }
      }
      resolve(list.length ? { ok: true, transcripts: list } : { ok: false, error: 'no-speech' });
    };

    rec.onerror = (ev) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        resolve({ ok: false, error: 'not-allowed' });
      } else if (ev.error === 'aborted') {
        resolve({ ok: false, error: 'aborted' });
      } else {
        resolve({ ok: false, error: 'no-speech' });
      }
    };

    rec.onend = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve({ ok: false, error: 'no-speech' });
      }
    };

    try {
      rec.start();
    } catch {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve({ ok: false, error: 'aborted' });
      }
    }
  });
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function normalizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

export interface PronunciationEvaluation {
  scorePct: number;
  matchedWords: boolean[];
  bestTranscript: string;
  passed: boolean;
}

export function evaluatePronunciation(target: string, transcripts: string[]): PronunciationEvaluation {
  const targetWords = normalizeWords(target);
  if (!targetWords.length || !transcripts.length) {
    return { scorePct: 0, matchedWords: targetWords.map(() => false), bestTranscript: '', passed: false };
  }

  let bestScore = -1;
  let bestMatched = targetWords.map(() => false);
  let bestTranscript = transcripts[0];

  for (const t of transcripts) {
    const spokenWords = normalizeWords(t);
    const matched = targetWords.map((tw) => {
      return spokenWords.some((sw) => {
        if (sw === tw) return true;
        const maxLen = Math.max(sw.length, tw.length);
        const dist = levenshtein(sw, tw);
        return maxLen >= 4 ? dist <= 1 : dist === 0;
      });
    });
    const hits = matched.filter(Boolean).length;
    const pct = Math.round((hits / targetWords.length) * 100);
    if (pct > bestScore) {
      bestScore = pct;
      bestMatched = matched;
      bestTranscript = t;
    }
  }

  return {
    scorePct: Math.max(0, bestScore),
    matchedWords: bestMatched,
    bestTranscript,
    passed: bestScore >= 75,
  };
}
