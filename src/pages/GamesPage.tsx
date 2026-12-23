import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Award, BarChart3, Check, Gamepad2, Lock, Mic, Sparkles, Timer, Trophy, Volume2, Zap } from 'lucide-react';
import confetti from 'canvas-confetti';
import { PHONICS_WORLDS } from '../data/phonicsData';
import { ProgressState } from '../types/app';
import {
  evaluatePronunciation,
  isSpeechRecognitionSupported,
  listenEnglishOnce,
  PronunciationEvaluation,
  speakText,
  speakWord,
} from '../utils/speech';
import { playCrystalTap, playGentleTryAgain, playSparkle, playSuccessChime } from '../utils/sound';
import { CRYSTAL_ACCESSORIES, GameKey, getGameStats, getTrophyBadges } from '../utils/gamification';

interface GamesPageProps {
  progress: ProgressState;
  onGameComplete: (game: GameKey, metric: number, stars: number, crystals: number) => void;
  onBuyOrEquipAccessory: (id: string, cost: number) => boolean;
}

type ActiveGame = 'hub' | 'speak' | 'catcher' | 'memory' | 'speedPop';

interface SpeakPromptItem {
  text: string;
  emoji: string;
  tip: string;
  mode: 'words' | 'sentences';
}

const SPEAK_PROMPTS: SpeakPromptItem[] = [
  // Words & Animals
  { text: 'elephant', emoji: '🐘', tip: 'el-e-phant (ph sounds like f!)', mode: 'words' },
  { text: 'butterfly', emoji: '🦋', tip: 'but-ter-fly', mode: 'words' },
  { text: 'giraffe', emoji: '🦒', tip: 'gi-raffe (soft g like j!)', mode: 'words' },
  { text: 'dolphin', emoji: '🐬', tip: 'dol-phin (ph sounds like f!)', mode: 'words' },
  { text: 'strawberry', emoji: '🍓', tip: 'straw-ber-ry', mode: 'words' },
  { text: 'penguin', emoji: '🐧', tip: 'pen-guin', mode: 'words' },
  { text: 'kangaroo', emoji: '🦘', tip: 'kan-ga-roo', mode: 'words' },
  { text: 'octopus', emoji: '🐙', tip: 'oc-to-pus', mode: 'words' },
  { text: 'snowflake', emoji: '❄️', tip: 'snow + flake', mode: 'words' },
  { text: 'golden', emoji: '🌟', tip: 'gold-en', mode: 'words' },
  // Daily Sentences (8-9yo)
  { text: 'Good morning, Mom!', emoji: '☀️', tip: 'Bright, friendly morning greeting', mode: 'sentences' },
  { text: 'May I borrow a pencil, please?', emoji: '✏️', tip: 'Polite classroom question', mode: 'sentences' },
  { text: 'Let us play jump rope together!', emoji: '🤸‍♀️', tip: 'Recess invitation', mode: 'sentences' },
  { text: 'I am looking for a book about dolphins.', emoji: '📚', tip: 'Library speaking practice', mode: 'sentences' },
  { text: 'The gentle elephant has a long trunk.', emoji: '🐘', tip: 'Clear pronunciation of gentle & trunk', mode: 'sentences' },
  { text: 'Have a wonderful day at school!', emoji: '🏫', tip: 'Warm daily wish', mode: 'sentences' },
];

interface WordPrompt {
  word: string;
  emoji: string;
}

function getAllGameWords(): WordPrompt[] {
  const list: WordPrompt[] = [];
  for (const w of PHONICS_WORLDS) {
    for (const item of w.words) {
      if (item.word.length <= 10) {
        list.push({ word: item.word, emoji: item.emoji });
      }
    }
  }
  return list;
}

export function GamesPage({ progress, onGameComplete, onBuyOrEquipAccessory }: GamesPageProps) {
  const [activeGame, setActiveGame] = useState<ActiveGame>('hub');
  const [shopToast, setShopToast] = useState<string | null>(null);
  const wordPool = useMemo(() => getAllGameWords(), []);
  const badges = useMemo(() => getTrophyBadges(progress), [progress]);
  const gameStats = useMemo(() => getGameStats(progress), [progress]);
  const statByKey = useMemo(
    () => Object.fromEntries(gameStats.items.map((it) => [it.key, it])) as Record<GameKey, (typeof gameStats.items)[number]>,
    [gameStats]
  );
  const maxGameCount = Math.max(1, ...gameStats.items.map((it) => it.count));

  // =============================================
  // Game 0: Duolingo-Style Speak & Shine!
  // =============================================
  const [speakMode, setSpeakMode] = useState<'words' | 'sentences'>('words');
  const [speakIdx, setSpeakIdx] = useState(0);
  const [listening, setListening] = useState(false);
  const [speakEval, setSpeakEval] = useState<PronunciationEvaluation | null>(null);
  const [speakError, setSpeakError] = useState<string | null>(null);
  const [speakStreak, setSpeakStreak] = useState(0);

  const speakList = useMemo(
    () => SPEAK_PROMPTS.filter((p) => p.mode === speakMode),
    [speakMode]
  );
  const activeSpeak = speakList[speakIdx % speakList.length];
  const micSupported = isSpeechRecognitionSupported();

  const startSpeakGame = () => {
    playCrystalTap();
    setSpeakIdx(0);
    setSpeakEval(null);
    setSpeakError(null);
    setSpeakStreak(0);
    setActiveGame('speak');
    speakText(speakList[0].text);
  };

  const handleMicPress = async () => {
    if (listening) return;
    playCrystalTap();
    setSpeakError(null);
    setSpeakEval(null);
    setListening(true);

    const res = await listenEnglishOnce(6500);
    setListening(false);

    if (!res.ok) {
      playGentleTryAgain();
      if (res.error === 'not-allowed') {
        setSpeakError('Hãy bấm "Cho phép / Allow" Micro trên trình duyệt để bé luyện nói nhé!');
      } else if (res.error === 'not-supported') {
        setSpeakError('Trình duyệt này chưa hỗ trợ Micro nhận diện giọng nói. Hãy mở bằng Google Chrome trên Android nhé!');
      } else {
        setSpeakError('Chưa nghe rõ giọng của bé — bấm nút Micro và nói to, rõ một chút nhé!');
      }
      return;
    }

    const evaluation = evaluatePronunciation(activeSpeak.text, res.transcripts);
    setSpeakEval(evaluation);
    if (evaluation.passed) {
      playSuccessChime();
      confetti({ particleCount: 55, spread: 65, origin: { y: 0.65 } });
      setSpeakStreak((s) => s + 1);
      onGameComplete('speak', (speakStreak + 1) * 10, 2, 5);
    } else {
      playGentleTryAgain();
      setSpeakStreak(0);
    }
  };

  // =============================================
  // Game 1: Snowflake Word Catcher
  // =============================================
  const [catcherRound, setCatcherRound] = useState(0);
  const [catcherScore, setCatcherScore] = useState(0);
  const [catcherCombo, setCatcherCombo] = useState(0);
  const [catcherTarget, setCatcherTarget] = useState<WordPrompt>(wordPool[0]);
  const [catcherFlakes, setCatcherFlakes] = useState<{ word: string; left: number; speed: number }[]>([]);
  const [catcherY, setCatcherY] = useState(0);
  const [catcherDone, setCatcherDone] = useState(false);
  const catcherRafRef = useRef<number | null>(null);

  const setupCatcherRound = (nextRound: number) => {
    const target = wordPool[Math.floor(Math.random() * wordPool.length)];
    const distractors = wordPool
      .filter((x) => x.word !== target.word)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((x) => x.word);
    const allWords = [target.word, ...distractors].sort(() => Math.random() - 0.5);
    const lanes = [8, 32, 56, 78];
    setCatcherTarget(target);
    setCatcherFlakes(
      allWords.map((w, idx) => ({
        word: w,
        left: lanes[idx],
        speed: 0.9 + (idx % 2) * 0.14,
      }))
    );
    setCatcherY(0);
    setCatcherRound(nextRound);
    speakWord(target.word, false);
  };

  const startCatcher = () => {
    playCrystalTap();
    setCatcherScore(0);
    setCatcherCombo(0);
    setCatcherDone(false);
    setActiveGame('catcher');
    setupCatcherRound(1);
  };

  useEffect(() => {
    if (activeGame !== 'catcher' || catcherDone) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setCatcherY((prev) => {
        const next = prev + dt * 13; // falls over ~7.5s
        if (next >= 92) {
          // Missed this snowflake -> gently advance
          playGentleTryAgain();
          setCatcherCombo(0);
          if (catcherRound >= 8) {
            setCatcherDone(true);
            return 92;
          }
          window.setTimeout(() => setupCatcherRound(catcherRound + 1), 150);
          return 0;
        }
        return next;
      });
      catcherRafRef.current = requestAnimationFrame(tick);
    };
    catcherRafRef.current = requestAnimationFrame(tick);
    return () => {
      if (catcherRafRef.current !== null) cancelAnimationFrame(catcherRafRef.current);
    };
  }, [activeGame, catcherDone, catcherRound]);

  useEffect(() => {
    if (catcherDone && activeGame === 'catcher') {
      playSuccessChime();
      confetti({ particleCount: 75, spread: 75, origin: { y: 0.65 } });
      onGameComplete('catcher', catcherScore, 2, 6);
    }
  }, [catcherDone]);

  const handleCatchFlake = (word: string) => {
    if (catcherDone) return;
    if (word === catcherTarget.word) {
      playSuccessChime();
      const nextCombo = catcherCombo + 1;
      setCatcherCombo(nextCombo);
      setCatcherScore((s) => s + 10 + Math.min(10, nextCombo * 2));
      if (catcherRound >= 8) {
        setCatcherDone(true);
      } else {
        setupCatcherRound(catcherRound + 1);
      }
    } else {
      playGentleTryAgain();
      setCatcherCombo(0);
    }
  };

  // =============================================
  // Game 2: Crystal Memory Match (6 Pairs)
  // =============================================
  interface MemCard {
    uid: string;
    pairKey: string;
    kind: 'emoji' | 'word';
    display: string;
  }
  const [memCards, setMemCards] = useState<MemCard[]>([]);
  const [memFlipped, setMemFlipped] = useState<number[]>([]);
  const [memMatched, setMemMatched] = useState<string[]>([]);
  const [memMoves, setMemMoves] = useState(0);
  const [memDone, setMemDone] = useState(false);

  const startMemory = () => {
    playCrystalTap();
    const chosen = [...wordPool].sort(() => Math.random() - 0.5).slice(0, 6);
    const deck: MemCard[] = [];
    chosen.forEach((item) => {
      deck.push({ uid: `${item.word}-e`, pairKey: item.word, kind: 'emoji', display: item.emoji });
      deck.push({ uid: `${item.word}-w`, pairKey: item.word, kind: 'word', display: item.word });
    });
    setMemCards(deck.sort(() => Math.random() - 0.5));
    setMemFlipped([]);
    setMemMatched([]);
    setMemMoves(0);
    setMemDone(false);
    setActiveGame('memory');
  };

  const handleMemTap = (idx: number) => {
    if (memDone || memFlipped.length >= 2 || memFlipped.includes(idx)) return;
    const card = memCards[idx];
    if (memMatched.includes(card.pairKey)) return;

    playCrystalTap();
    if (card.kind === 'word') speakWord(card.display, false);

    const nextFlipped = [...memFlipped, idx];
    setMemFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      const nextMoves = memMoves + 1;
      setMemMoves(nextMoves);
      const a = memCards[nextFlipped[0]];
      const b = memCards[nextFlipped[1]];
      if (a.pairKey === b.pairKey) {
        playSuccessChime();
        const nextMatched = [...memMatched, a.pairKey];
        setMemMatched(nextMatched);
        setMemFlipped([]);
        speakWord(a.pairKey, false);
        if (nextMatched.length === 6) {
          setMemDone(true);
          confetti({ particleCount: 80, spread: 75, origin: { y: 0.65 } });
          onGameComplete('memory', nextMoves, 3, 8);
        }
      } else {
        window.setTimeout(() => {
          setMemFlipped([]);
        }, 700);
      }
    }
  };

  // =============================================
  // Game 3: Speed Quiz Pop! (45s Arcade)
  // =============================================
  const [speedTime, setSpeedTime] = useState(45);
  const [speedScore, setSpeedScore] = useState(0);
  const [speedCombo, setSpeedCombo] = useState(0);
  const [speedPrompt, setSpeedPrompt] = useState<{ emoji: string; question: string; options: string[]; answer: string; speak: string }>({
    emoji: '🦁',
    question: 'Tap the matching word!',
    options: ['lion', 'frog', 'star'],
    answer: 'lion',
    speak: 'lion',
  });
  const [speedDone, setSpeedDone] = useState(false);

  const nextSpeedQuestion = () => {
    const useGrammar = Math.random() < 0.35;
    if (useGrammar) {
      const miniGrammar = [
        { emoji: '🦉', question: '___ owl', options: ['a', 'an'], answer: 'an', speak: 'an owl' },
        { emoji: '🦊', question: '___ fox', options: ['a', 'an'], answer: 'a', speak: 'a fox' },
        { emoji: '🧊', question: '___ ice cube', options: ['a', 'an'], answer: 'an', speak: 'an ice cube' },
        { emoji: '👧', question: 'She ___ singing!', options: ['am', 'is', 'are'], answer: 'is', speak: 'She is singing' },
        { emoji: '🦋', question: 'They ___ flying!', options: ['am', 'is', 'are'], answer: 'are', speak: 'They are flying' },
        { emoji: '🐧', question: 'Penguins ___ fly.', options: ['can', "can't"], answer: "can't", speak: "Penguins can't fly" },
      ];
      const pick = miniGrammar[Math.floor(Math.random() * miniGrammar.length)];
      setSpeedPrompt(pick);
      return;
    }

    const target = wordPool[Math.floor(Math.random() * wordPool.length)];
    const others = wordPool
      .filter((x) => x.word !== target.word)
      .sort(() => Math.random() - 0.5)
      .slice(0, 2)
      .map((x) => x.word);
    setSpeedPrompt({
      emoji: target.emoji,
      question: 'Pick the word!',
      options: [target.word, ...others].sort(() => Math.random() - 0.5),
      answer: target.word,
      speak: target.word,
    });
  };

  const startSpeedPop = () => {
    playCrystalTap();
    setSpeedTime(45);
    setSpeedScore(0);
    setSpeedCombo(0);
    setSpeedDone(false);
    setActiveGame('speedPop');
    nextSpeedQuestion();
  };

  useEffect(() => {
    if (activeGame !== 'speedPop' || speedDone) return;
    const id = window.setInterval(() => {
      setSpeedTime((t) => {
        if (t <= 1) {
          setSpeedDone(true);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeGame, speedDone]);

  useEffect(() => {
    if (speedDone && activeGame === 'speedPop') {
      playSuccessChime();
      confetti({ particleCount: 80, spread: 75, origin: { y: 0.65 } });
      onGameComplete('speedPop', speedScore, 2, 7);
    }
  }, [speedDone]);

  const handleSpeedTap = (opt: string) => {
    if (speedDone) return;
    if (opt === speedPrompt.answer) {
      playSuccessChime();
      speakText(speedPrompt.speak);
      const nextCombo = speedCombo + 1;
      setSpeedCombo(nextCombo);
      setSpeedScore((s) => s + 10 + Math.min(10, nextCombo * 2));
      nextSpeedQuestion();
    } else {
      playGentleTryAgain();
      setSpeedCombo(0);
    }
  };

  // =============================================
  // Render Active Mini-Games
  // =============================================
  if (activeGame === 'speak') {
    const words = activeSpeak.text.split(' ');
    return (
      <div className="space-y-4 pb-6 animate-pop-in">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setActiveGame('hub')}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-pink-600 border border-pink-200 shadow-sm"
          >
            <ArrowLeft className="h-4 w-4" /> Arcade
          </button>
          <span className="rounded-full bg-pink-100 px-3 py-1 text-xs font-extrabold text-pink-700">
            🎤 Streak: {speakStreak} 🔥
          </span>
        </div>

        {/* Mode Switcher */}
        <div className="glass-card rounded-3xl p-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setSpeakMode('words');
              setSpeakIdx(0);
              setSpeakEval(null);
              setSpeakError(null);
            }}
            className={`rounded-2xl py-2 font-display text-xs font-bold ${
              speakMode === 'words' ? 'bg-pink-500 text-white shadow' : 'text-slate-600'
            }`}
          >
            🦁 Words & Animals
          </button>
          <button
            type="button"
            onClick={() => {
              setSpeakMode('sentences');
              setSpeakIdx(0);
              setSpeakEval(null);
              setSpeakError(null);
            }}
            className={`rounded-2xl py-2 font-display text-xs font-bold ${
              speakMode === 'sentences' ? 'bg-sky-500 text-white shadow' : 'text-slate-600'
            }`}
          >
            💬 Daily Sentences
          </button>
        </div>

        <div className="glass-card rounded-3xl p-5 text-center space-y-4">
          <div className="text-6xl animate-float">{activeSpeak.emoji}</div>

          {/* Target words with Duolingo-style green/rose feedback */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {words.map((w, i) => {
              const matched = speakEval?.matchedWords[i];
              return (
                <span
                  key={`${w}-${i}`}
                  className={`rounded-2xl px-3 py-1.5 font-display text-2xl sm:text-3xl font-bold transition-all ${
                    speakEval
                      ? matched
                        ? 'bg-emerald-100 text-emerald-700 border-2 border-emerald-400'
                        : 'bg-rose-100 text-rose-600 border-2 border-rose-300'
                      : 'bg-pink-50 text-slate-800 border-2 border-pink-100'
                  }`}
                >
                  {w}
                </span>
              );
            })}
          </div>

          <p className="text-xs font-bold text-sky-600">💡 {activeSpeak.tip}</p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => speakText(activeSpeak.text)}
              className="ice-btn inline-flex items-center gap-1.5 rounded-2xl px-5 py-3 font-display text-sm font-bold text-white"
            >
              <Volume2 className="h-4 w-4" /> Listen Model
            </button>

            <button
              type="button"
              disabled={listening}
              onClick={handleMicPress}
              className={`inline-flex items-center gap-2 rounded-2xl px-6 py-3 font-display text-base font-bold text-white transition-all ${
                listening
                  ? 'bg-rose-500 animate-pulse shadow-lg'
                  : 'pink-btn'
              }`}
            >
              <Mic className="h-5 w-5" />
              {listening ? 'Listening... Speak!' : 'Tap & Say It!'}
            </button>
          </div>

          {!micSupported && (
            <p className="text-xs font-bold text-amber-700 bg-amber-50 rounded-xl px-3 py-2 border border-amber-200">
              Mẹo: Mở app bằng Google Chrome trên Android để dùng Micro chấm điểm phát âm nhé!
            </p>
          )}

          {speakError && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs font-bold text-amber-800">
              {speakError}
            </div>
          )}

          {speakEval && (
            <div
              className={`rounded-2xl p-4 border-2 space-y-2 animate-pop-in ${
                speakEval.passed
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-amber-50 border-amber-300 text-amber-900'
              }`}
            >
              <p className="font-display text-lg font-bold">
                {speakEval.passed
                  ? `🌟 Awesome! ${speakEval.scorePct}% Accurate! (+2⭐ +5💎)`
                  : `Almost there (${speakEval.scorePct}%) — Tap Mic & try again!`}
              </p>
              <p className="text-xs font-semibold">
                Heard: “<span className="font-extrabold">{speakEval.bestTranscript}</span>”
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              playCrystalTap();
              setSpeakIdx((i) => (i + 1) % speakList.length);
              setSpeakEval(null);
              setSpeakError(null);
            }}
            className="gold-btn w-full rounded-2xl py-3 font-display text-base font-bold text-amber-950"
          >
            Next Speaking Card →
          </button>
        </div>
      </div>
    );
  }

  if (activeGame === 'catcher') {
    return (
      <div className="space-y-3 pb-6 animate-pop-in">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setActiveGame('hub')}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-pink-600 border border-pink-200 shadow-sm"
          >
            <ArrowLeft className="h-4 w-4" /> Arcade
          </button>
          <div className="flex gap-2 text-xs font-extrabold">
            <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-700">Score: {catcherScore}</span>
            <span className="rounded-full bg-pink-100 px-3 py-1 text-pink-700">Combo: {catcherCombo}🔥</span>
            <span className="rounded-full bg-sky-100 px-3 py-1 text-sky-700">{catcherRound}/8</span>
          </div>
        </div>

        {!catcherDone ? (
          <div className="glass-card rounded-3xl p-4 space-y-3">
            <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-sky-100 to-pink-100 px-4 py-2.5">
              <div className="flex items-center gap-3">
                <span className="text-4xl">{catcherTarget.emoji}</span>
                <div>
                  <p className="text-[11px] font-extrabold uppercase text-pink-600">Catch the matching snowflake!</p>
                  <p className="font-display text-lg font-bold text-slate-800">Listen & Tap!</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => speakWord(catcherTarget.word, false)}
                className="pink-btn flex h-11 w-11 items-center justify-center rounded-2xl text-white"
                aria-label="Hear word"
              >
                <Volume2 className="h-5 w-5" />
              </button>
            </div>

            <div className="relative h-80 w-full overflow-hidden rounded-3xl bg-gradient-to-b from-sky-200/70 via-pink-100/70 to-white border-2 border-white shadow-inner">
              {catcherFlakes.map((flake) => (
                <button
                  key={`${catcherRound}-${flake.word}`}
                  type="button"
                  onClick={() => handleCatchFlake(flake.word)}
                  style={{
                    left: `${flake.left}%`,
                    top: `${Math.min(78, catcherY * flake.speed)}%`,
                  }}
                  className="absolute -translate-x-0 rounded-2xl bg-white/95 border-2 border-sky-300 px-3.5 py-2 font-display text-base font-bold text-pink-700 shadow-md active:scale-90 transition-transform"
                >
                  ❄️ {flake.word}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="glass-card rounded-3xl p-6 text-center space-y-3 animate-pop-in">
            <div className="text-6xl animate-float">❄️🏆</div>
            <h2 className="font-display text-2xl font-bold text-pink-700">Snowflake Catcher Complete!</h2>
            <p className="font-display text-4xl font-bold text-amber-500">{catcherScore} pts</p>
            <p className="text-sm font-bold text-emerald-600">Earned +2⭐ +6💎!</p>
            <div className="flex gap-2 justify-center pt-2">
              <button type="button" onClick={startCatcher} className="pink-btn rounded-2xl px-6 py-3 font-display text-sm font-bold text-white">
                Play Again
              </button>
              <button type="button" onClick={() => setActiveGame('hub')} className="rounded-2xl bg-pink-100 px-5 py-3 font-display text-sm font-bold text-pink-700">
                Back to Arcade
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (activeGame === 'memory') {
    return (
      <div className="space-y-3 pb-6 animate-pop-in">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setActiveGame('hub')}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-pink-600 border border-pink-200 shadow-sm"
          >
            <ArrowLeft className="h-4 w-4" /> Arcade
          </button>
          <div className="flex gap-2 text-xs font-extrabold">
            <span className="rounded-full bg-pink-100 px-3 py-1 text-pink-700">Pairs: {memMatched.length}/6</span>
            <span className="rounded-full bg-sky-100 px-3 py-1 text-sky-700">Moves: {memMoves}</span>
          </div>
        </div>

        {!memDone ? (
          <div className="glass-card rounded-3xl p-4 space-y-3">
            <p className="text-center text-xs font-extrabold text-pink-600">
              Match each picture with its English word!
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              {memCards.map((card, idx) => {
                const isOpen = memFlipped.includes(idx) || memMatched.includes(card.pairKey);
                const isSolved = memMatched.includes(card.pairKey);
                return (
                  <button
                    key={card.uid}
                    type="button"
                    onClick={() => handleMemTap(idx)}
                    className={`h-24 rounded-2xl border-2 flex items-center justify-center p-2 transition-all active:scale-95 ${
                      isSolved
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                        : isOpen
                        ? 'bg-white border-pink-400 text-slate-800 shadow-md'
                        : 'bg-gradient-to-br from-pink-400 to-sky-400 border-white text-white shadow'
                    }`}
                  >
                    {isOpen ? (
                      card.kind === 'emoji' ? (
                        <span className="text-4xl">{card.display}</span>
                      ) : (
                        <span className="font-display text-base font-bold break-all">{card.display}</span>
                      )
                    ) : (
                      <span className="text-2xl">❄️</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="glass-card rounded-3xl p-6 text-center space-y-3 animate-pop-in">
            <div className="text-6xl animate-float">🃏🌟</div>
            <h2 className="font-display text-2xl font-bold text-pink-700">Memory Match Master!</h2>
            <p className="font-display text-2xl font-bold text-sky-600">Finished in {memMoves} moves!</p>
            <p className="text-sm font-bold text-emerald-600">Earned +3⭐ +8💎!</p>
            <div className="flex gap-2 justify-center pt-2">
              <button type="button" onClick={startMemory} className="pink-btn rounded-2xl px-6 py-3 font-display text-sm font-bold text-white">
                Play Again
              </button>
              <button type="button" onClick={() => setActiveGame('hub')} className="rounded-2xl bg-pink-100 px-5 py-3 font-display text-sm font-bold text-pink-700">
                Back to Arcade
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (activeGame === 'speedPop') {
    return (
      <div className="space-y-3 pb-6 animate-pop-in">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setActiveGame('hub')}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-pink-600 border border-pink-200 shadow-sm"
          >
            <ArrowLeft className="h-4 w-4" /> Arcade
          </button>
          <div className="flex gap-2 text-xs font-extrabold">
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-3 py-1 text-rose-700">
              <Timer className="h-3.5 w-3.5" /> {speedTime}s
            </span>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-700">Score: {speedScore}</span>
            <span className="rounded-full bg-pink-100 px-3 py-1 text-pink-700">{speedCombo}🔥</span>
          </div>
        </div>

        {!speedDone ? (
          <div className="glass-card rounded-3xl p-6 text-center space-y-5">
            <div className="text-7xl animate-float">{speedPrompt.emoji}</div>
            <h3 className="font-display text-2xl font-bold text-slate-800">{speedPrompt.question}</h3>
            <div className={`grid gap-3 ${speedPrompt.options.length === 2 ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-3'}`}>
              {speedPrompt.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleSpeedTap(opt)}
                  className="gold-btn rounded-2xl py-4 font-display text-xl font-bold text-amber-950"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="glass-card rounded-3xl p-6 text-center space-y-3 animate-pop-in">
            <div className="text-6xl animate-float">⚡👑</div>
            <h2 className="font-display text-2xl font-bold text-pink-700">Time’s Up, Superstar!</h2>
            <p className="font-display text-4xl font-bold text-amber-500">{speedScore} pts</p>
            <p className="text-sm font-bold text-emerald-600">Earned +2⭐ +7💎!</p>
            <div className="flex gap-2 justify-center pt-2">
              <button type="button" onClick={startSpeedPop} className="pink-btn rounded-2xl px-6 py-3 font-display text-sm font-bold text-white">
                Play Again
              </button>
              <button type="button" onClick={() => setActiveGame('hub')} className="rounded-2xl bg-pink-100 px-5 py-3 font-display text-sm font-bold text-pink-700">
                Back to Arcade
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =============================================
  // Arcade Hub + Crystal Shop + Badges
  // =============================================
  const launchByKey = (key: GameKey) => {
    if (key === 'speak') startSpeakGame();
    else if (key === 'catcher') startCatcher();
    else if (key === 'memory') startMemory();
    else startSpeedPop();
  };

  return (
    <div className="space-y-4 pb-6 animate-pop-in">
      <div className="glass-card rounded-3xl p-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-pink-700 flex items-center gap-2">
            <Gamepad2 className="h-6 w-6 text-pink-500" /> Elsa’s Fun Arcade
          </h2>
          <p className="text-xs font-semibold text-slate-600">
            Play mini-games, collect trophies & unlock cute companions!
          </p>
        </div>
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-700">
          🎮 {progress.gamesPlayed} played
        </span>
      </div>

      {/* Elsa Recommends New / Least-Played Game */}
      <div className="rounded-3xl bg-gradient-to-r from-fuchsia-500 via-pink-500 to-amber-400 p-4 text-white shadow-lg">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/25 px-2.5 py-0.5 text-[10px] font-extrabold uppercase">
              <Sparkles className="h-3 w-3" />
              {gameStats.recommended.isNew ? 'Try a New Game! (+2⭐ Bonus)' : 'Elsa’s Next Challenge!'}
            </span>
            <h3 className="mt-1 font-display text-lg font-bold truncate">
              {gameStats.recommended.emoji} {gameStats.recommended.title}
            </h3>
            <p className="text-xs font-semibold text-white/95">
              {gameStats.recommended.isNew
                ? 'You have not tried this game yet — tap to get a first-time bonus!'
                : `Played ${gameStats.recommended.count} time(s) — let’s level it up!`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => launchByKey(gameStats.recommended.key)}
            className="gold-btn shrink-0 rounded-2xl px-4 py-2.5 font-display text-sm font-bold text-amber-950"
          >
            Play Now!
          </button>
        </div>
      </div>

      {/* 4 Mini-Games */}
      <div className="grid grid-cols-1 gap-3">
        <button
          type="button"
          onClick={startSpeakGame}
          className="rounded-3xl p-4 text-left text-white shadow-lg bg-gradient-to-r from-pink-500 via-rose-400 to-amber-400 active:scale-[0.98] transition-transform"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-[10px] font-extrabold uppercase">
                  Duolingo Style • Played {statByKey.speak.count}x
                </span>
                <span className="rounded-full bg-amber-300 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-950">
                  {statByKey.speak.statusLabel}
                </span>
              </div>
              <h3 className="mt-1 font-display text-xl font-bold">🎤 Speak & Shine!</h3>
              <p className="text-xs font-semibold text-white/95">Tap the mic & pronounce words & sentences aloud!</p>
            </div>
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/25 text-3xl">🎤</div>
          </div>
        </button>

        <button
          type="button"
          onClick={startCatcher}
          className="rounded-3xl p-4 text-left text-white shadow-lg bg-gradient-to-r from-sky-400 via-cyan-400 to-pink-400 active:scale-[0.98] transition-transform"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-[10px] font-extrabold uppercase">
                  Best: {progress.gameHighScores.catcher} • Played {statByKey.catcher.count}x
                </span>
                <span className="rounded-full bg-amber-300 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-950">
                  {statByKey.catcher.statusLabel}
                </span>
              </div>
              <h3 className="mt-1 font-display text-xl font-bold">❄️ Snowflake Word Catcher</h3>
              <p className="text-xs font-semibold text-white/95">Tap the falling snowflake that matches the voice!</p>
            </div>
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/25 text-3xl">❄️</div>
          </div>
        </button>

        <button
          type="button"
          onClick={startMemory}
          className="rounded-3xl p-4 text-left text-white shadow-lg bg-gradient-to-r from-pink-400 via-fuchsia-400 to-purple-400 active:scale-[0.98] transition-transform"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-[10px] font-extrabold uppercase">
                  {progress.gameHighScores.memoryBestMoves > 0 ? `Best: ${progress.gameHighScores.memoryBestMoves} moves` : '6 Pairs'} • Played {statByKey.memory.count}x
                </span>
                <span className="rounded-full bg-amber-300 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-950">
                  {statByKey.memory.statusLabel}
                </span>
              </div>
              <h3 className="mt-1 font-display text-xl font-bold">🃏 Crystal Memory Match</h3>
              <p className="text-xs font-semibold text-white/95">Flip cards to match animals & English words!</p>
            </div>
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/25 text-3xl">🃏</div>
          </div>
        </button>

        <button
          type="button"
          onClick={startSpeedPop}
          className="rounded-3xl p-4 text-left text-white shadow-lg bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 active:scale-[0.98] transition-transform"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-[10px] font-extrabold uppercase flex items-center gap-1 w-fit">
                  <Zap className="h-3 w-3" /> Best: {progress.gameHighScores.speedPop} • Played {statByKey.speedPop.count}x
                </span>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-extrabold text-rose-600">
                  {statByKey.speedPop.statusLabel}
                </span>
              </div>
              <h3 className="mt-1 font-display text-xl font-bold">⚡ Speed Quiz Pop!</h3>
              <p className="text-xs font-semibold text-white/95">Beat the clock on words & quick grammar!</p>
            </div>
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/25 text-3xl">⚡</div>
          </div>
        </button>
      </div>

      {/* My Play Stats (Most vs Least Played) */}
      <div className="glass-card rounded-3xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-pink-700 flex items-center gap-1.5">
            <BarChart3 className="h-5 w-5 text-sky-500" /> My Play Stats
          </h3>
          <span className="text-[11px] font-bold text-slate-500">
            {gameStats.unplayedCount > 0 ? `${gameStats.unplayedCount} new to try!` : 'All games tried! 🎉'}
          </span>
        </div>
        <div className="space-y-2.5">
          {[...gameStats.items]
            .sort((a, b) => b.count - a.count)
            .map((item) => {
              const pct = item.count === 0 ? 6 : Math.round((item.count / maxGameCount) * 100);
              return (
                <div key={item.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-700">
                      {item.emoji} {item.title}
                    </span>
                    <span className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          item.statusKind === 'favorite'
                            ? 'bg-amber-100 text-amber-700'
                            : item.statusKind === 'new'
                            ? 'bg-pink-100 text-pink-700'
                            : item.statusKind === 'tryMore'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-sky-100 text-sky-700'
                        }`}
                      >
                        {item.statusLabel}
                      </span>
                      <span className="text-slate-600 w-12 text-right">{item.count}x</span>
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-pink-50">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        item.statusKind === 'favorite'
                          ? 'bg-gradient-to-r from-amber-400 to-rose-400'
                          : item.statusKind === 'new'
                          ? 'bg-pink-200'
                          : 'bg-gradient-to-r from-sky-400 to-pink-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
        </div>
      </div>

      {/* Elsa's Crystal Companion Shop */}
      <div className="glass-card rounded-3xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-pink-700 flex items-center gap-1.5">
            <Sparkles className="h-5 w-5 text-amber-500" /> Crystal Companion Shop
          </h3>
          <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-extrabold text-sky-700">
            💎 {progress.crystals}
          </span>
        </div>
        {shopToast && (
          <div className="rounded-2xl bg-amber-100 border border-amber-300 px-3 py-2 text-center text-xs font-extrabold text-amber-800">
            {shopToast}
          </div>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {CRYSTAL_ACCESSORIES.map((item) => {
            const owned = progress.unlockedAccessories.includes(item.id);
            const equipped = progress.equippedAccessory === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  const ok = onBuyOrEquipAccessory(item.id, item.cost);
                  if (ok) {
                    playSparkle();
                    if (!owned) confetti({ particleCount: 45, spread: 60, origin: { y: 0.7 } });
                  } else {
                    playGentleTryAgain();
                    setShopToast(`Need ${item.cost} 💎! Play games or lessons to earn more.`);
                    window.setTimeout(() => setShopToast(null), 2200);
                  }
                }}
                className={`rounded-2xl p-3 text-center border-2 transition-all active:scale-95 ${
                  equipped
                    ? 'bg-pink-100 border-pink-400 shadow-sm'
                    : owned
                    ? 'bg-white border-sky-200'
                    : 'bg-white/70 border-dashed border-pink-200'
                }`}
              >
                <div className="text-4xl">{item.emoji}</div>
                <p className="mt-1 font-display text-sm font-bold text-slate-800">{item.name}</p>
                <p className="text-[10px] font-semibold text-slate-500">{item.desc}</p>
                <div className="mt-1.5">
                  {equipped ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-pink-500 px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                      <Check className="h-3 w-3" /> Equipped
                    </span>
                  ) : owned ? (
                    <span className="inline-block rounded-full bg-sky-100 px-2.5 py-0.5 text-[10px] font-extrabold text-sky-700">
                      Tap to Equip
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-700">
                      <Lock className="h-3 w-3" /> {item.cost} 💎
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Trophy Badges */}
      <div className="glass-card rounded-3xl p-4 space-y-3">
        <h3 className="font-display text-lg font-bold text-pink-700 flex items-center gap-1.5">
          <Trophy className="h-5 w-5 text-amber-500" /> Trophy Badges ({badges.filter((b) => b.unlocked).length}/{badges.length})
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {badges.map((b) => (
            <div
              key={b.id}
              className={`rounded-2xl p-2.5 text-center border ${
                b.unlocked ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-200 opacity-55 grayscale'
              }`}
            >
              <div className="text-3xl">{b.emoji}</div>
              <p className="mt-1 font-display text-xs font-bold text-slate-800">{b.title}</p>
              <p className="text-[10px] font-semibold text-slate-500 leading-tight">{b.desc}</p>
              {b.unlocked && <Award className="mx-auto mt-1 h-3.5 w-3.5 text-amber-500" />}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
