import { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Sparkles, Volume2 } from 'lucide-react';
import confetti from 'canvas-confetti';
import { GRAMMAR_UNITS } from '../data/grammarData';
import { GrammarUnit, ProgressState } from '../types/app';
import { speakText } from '../utils/speech';
import { playCrystalTap, playGentleTryAgain, playSuccessChime } from '../utils/sound';

interface GrammarPageProps {
  progress: ProgressState;
  onUnitCompleted: (unitId: string, score: number) => void;
}

export function GrammarPage({ progress, onUnitCompleted }: GrammarPageProps) {
  const [activeUnit, setActiveUnit] = useState<GrammarUnit | null>(null);
  const [phase, setPhase] = useState<'rule' | 'quiz' | 'summary'>('rule');
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [pickedOption, setPickedOption] = useState<string | null>(null);
  const [sentenceTokens, setSentenceTokens] = useState<string[]>([]);
  const [usedWordIndices, setUsedWordIndices] = useState<number[]>([]);

  const currentQ = activeUnit ? activeUnit.questions[qIdx] : null;

  const scrambledWords = useMemo(() => {
    if (!currentQ?.wordsToOrder) return [];
    return [...currentQ.wordsToOrder]
      .map((w, orig) => ({ w, orig }))
      .sort((a, b) => a.w.localeCompare(b.w));
  }, [currentQ]);

  const startUnit = (unit: GrammarUnit) => {
    playCrystalTap();
    setActiveUnit(unit);
    setPhase('rule');
    setQIdx(0);
    setScore(0);
    setFeedback('idle');
    setPickedOption(null);
    setSentenceTokens([]);
    setUsedWordIndices([]);
  };

  const handleChoice = (option: string) => {
    if (!currentQ || feedback === 'correct') return;
    setPickedOption(option);
    if (option === currentQ.answer) {
      playSuccessChime();
      setFeedback('correct');
      setScore((s) => s + 1);
      speakText(currentQ.sentenceTemplate ? currentQ.sentenceTemplate.replace('___', option) : option);
    } else {
      playGentleTryAgain();
      setFeedback('wrong');
    }
  };

  const handleSentenceWordTap = (word: string, listIdx: number) => {
    if (!currentQ || feedback === 'correct' || usedWordIndices.includes(listIdx)) return;
    playCrystalTap();
    speakText(word, 0.9);
    const nextTokens = [...sentenceTokens, word];
    const nextUsed = [...usedWordIndices, listIdx];
    setSentenceTokens(nextTokens);
    setUsedWordIndices(nextUsed);

    if (currentQ.wordsToOrder && nextTokens.length === currentQ.wordsToOrder.length) {
      const built = nextTokens.join(' ');
      if (built === currentQ.correctSentence) {
        playSuccessChime();
        setFeedback('correct');
        setScore((s) => s + 1);
        speakText(currentQ.correctSentence);
      } else {
        playGentleTryAgain();
        setFeedback('wrong');
        window.setTimeout(() => {
          setSentenceTokens([]);
          setUsedWordIndices([]);
          setFeedback('idle');
        }, 850);
      }
    }
  };

  const handleNextQuestion = () => {
    if (!activeUnit) return;
    playCrystalTap();
    if (qIdx + 1 < activeUnit.questions.length) {
      setQIdx(qIdx + 1);
      setFeedback('idle');
      setPickedOption(null);
      setSentenceTokens([]);
      setUsedWordIndices([]);
    } else {
      playSuccessChime();
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.65 } });
      onUnitCompleted(activeUnit.id, score);
      setPhase('summary');
    }
  };

  if (activeUnit) {
    if (phase === 'rule') {
      return (
        <div className="space-y-4 pb-6 animate-pop-in">
          <button
            type="button"
            onClick={() => setActiveUnit(null)}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-pink-600 shadow-sm border border-pink-200"
          >
            <ArrowLeft className="h-4 w-4" /> Grammar Garden
          </button>

          <div className="glass-card rounded-3xl p-5 space-y-4 text-center">
            <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br ${activeUnit.color} text-4xl shadow-md`}>
              {activeUnit.emoji}
            </div>
            <div>
              <span className="rounded-full bg-pink-100 px-3 py-1 text-xs font-extrabold text-pink-700">
                Unit {activeUnit.unitNumber}
              </span>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-slate-800">{activeUnit.title}</h2>
              <p className="mt-1 text-sm font-bold text-pink-600">{activeUnit.ruleTitle}</p>
            </div>

            <div className="space-y-2 text-left">
              {activeUnit.ruleExamples.map((ex, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between gap-2 rounded-2xl bg-pink-50/90 px-4 py-3 border border-pink-100"
                >
                  <div>
                    <p className="text-[11px] font-extrabold uppercase text-pink-500">{ex.label}</p>
                    <p className="font-display text-base font-bold text-slate-800">{ex.example}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakText(ex.example)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-pink-600 shadow-sm"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            {progress.profile.showViHints && (
              <div className="rounded-2xl bg-sky-50 p-3 text-left text-xs font-semibold text-sky-800 border border-sky-200">
                🇻🇳 Mẹo nhỏ: {activeUnit.viSummary}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                playCrystalTap();
                setPhase('quiz');
              }}
              className="pink-btn w-full rounded-2xl py-3.5 font-display text-lg font-bold text-white"
            >
              Start {activeUnit.questions.length} Magic Quests! ✨
            </button>
          </div>
        </div>
      );
    }

    if (phase === 'summary') {
      const total = activeUnit.questions.length;
      return (
        <div className="glass-card rounded-3xl p-6 text-center space-y-4 animate-pop-in">
          <div className="text-6xl animate-float">🏆</div>
          <h2 className="font-display text-2xl font-bold text-pink-700">Unit {activeUnit.unitNumber} Complete!</h2>
          <p className="font-display text-4xl font-bold text-amber-500">
            {score} / {total}
          </p>
          <p className="text-sm font-bold text-slate-600">
            You earned +{Math.max(2, Math.round((score / total) * 4))}⭐ and +{score * 2}💎!
          </p>
          <div className="flex flex-col gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setActiveUnit(null)}
              className="pink-btn rounded-2xl py-3 font-display text-base font-bold text-white"
            >
              Back to Grammar Garden
            </button>
            <button
              type="button"
              onClick={() => startUnit(activeUnit)}
              className="rounded-2xl bg-pink-100 py-2.5 font-display text-sm font-bold text-pink-700"
            >
              Play Again
            </button>
          </div>
        </div>
      );
    }

    // Quiz Phase
    if (currentQ) {
      return (
        <div className="space-y-4 pb-6 animate-pop-in">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setActiveUnit(null)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-pink-600 shadow-sm border border-pink-200"
            >
              <ArrowLeft className="h-4 w-4" /> Units
            </button>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-700">
                ⭐ {score}
              </span>
              <span className="rounded-full bg-pink-100 px-3 py-1 text-xs font-extrabold text-pink-700">
                {qIdx + 1}/{activeUnit.questions.length}
              </span>
            </div>
          </div>

          <div className="glass-card rounded-3xl p-5 space-y-4 text-center">
            <div className="text-6xl animate-float">{currentQ.emoji}</div>
            <p className="text-xs font-extrabold uppercase tracking-wide text-pink-500">
              {currentQ.type === 'sentence' ? '🚂 Magic Sentence Train' : currentQ.type === 'fix' ? '🪄 Fix the Magic Mistake' : '💎 Crystal Choice'}
            </p>
            <h3 className="font-display text-lg font-bold text-slate-700">{currentQ.prompt}</h3>

            {currentQ.type === 'choice' && currentQ.sentenceTemplate && (
              <div className="rounded-2xl bg-pink-50 px-4 py-4 border-2 border-pink-100 font-display text-2xl font-bold text-slate-800">
                {currentQ.sentenceTemplate.replace('___', feedback === 'correct' && currentQ.answer ? currentQ.answer : '_____')}
              </div>
            )}

            {currentQ.type === 'fix' && currentQ.wrongSentence && (
              <div className="rounded-2xl bg-rose-50 px-4 py-3 border-2 border-rose-200 font-display text-xl font-bold text-rose-600 line-through decoration-2">
                {currentQ.wrongSentence}
              </div>
            )}

            {(currentQ.type === 'choice' || currentQ.type === 'fix') && currentQ.options && (
              <div className={`grid gap-2.5 ${currentQ.options.length === 3 ? 'grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'}`}>
                {currentQ.options.map((opt) => {
                  const isPicked = pickedOption === opt;
                  const isRight = opt === currentQ.answer;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleChoice(opt)}
                      className={`rounded-2xl border-2 px-4 py-3.5 font-display text-lg font-bold shadow-sm transition-all active:scale-95 ${
                        feedback === 'correct' && isRight
                          ? 'bg-emerald-400 border-emerald-600 text-white'
                          : isPicked && !isRight
                          ? 'bg-rose-100 border-rose-400 text-rose-700'
                          : 'bg-white border-pink-200 text-slate-800 hover:border-pink-400'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            )}

            {currentQ.type === 'sentence' && (
              <div className="space-y-3">
                <div className="flex min-h-[60px] flex-wrap items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-pink-300 bg-pink-50/70 p-3">
                  {sentenceTokens.length === 0 ? (
                    <span className="text-sm font-bold text-pink-300">Tap word cars below in order!</span>
                  ) : (
                    sentenceTokens.map((tok, i) => (
                      <span
                        key={i}
                        className="rounded-xl bg-gradient-to-br from-pink-500 to-fuchsia-500 px-3 py-1.5 font-display text-base font-bold text-white shadow-sm"
                      >
                        {tok}
                      </span>
                    ))
                  )}
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  {scrambledWords.map((item, listIdx) => {
                    const used = usedWordIndices.includes(listIdx);
                    return (
                      <button
                        key={`${item.w}-${listIdx}`}
                        type="button"
                        disabled={used}
                        onClick={() => handleSentenceWordTap(item.w, listIdx)}
                        className={`rounded-2xl border-2 px-4 py-2.5 font-display text-base font-bold transition-all active:scale-95 ${
                          used
                            ? 'bg-slate-100 border-slate-200 text-slate-300'
                            : 'bg-white border-sky-300 text-slate-800 shadow-sm hover:border-pink-400'
                        }`}
                      >
                        {item.w}
                      </button>
                    );
                  })}
                </div>
                {sentenceTokens.length > 0 && feedback !== 'correct' && (
                  <button
                    type="button"
                    onClick={() => {
                      setSentenceTokens([]);
                      setUsedWordIndices([]);
                    }}
                    className="text-xs font-extrabold text-pink-500 underline"
                  >
                    Clear train
                  </button>
                )}
              </div>
            )}

            {progress.profile.showViHints && feedback !== 'correct' && (
              <p className="text-xs font-semibold text-sky-700 bg-sky-50 rounded-xl px-3 py-2 border border-sky-100">
                🇻🇳 {currentQ.viHint}
              </p>
            )}

            {feedback === 'correct' && (
              <div className="rounded-2xl bg-emerald-50 p-3.5 border-2 border-emerald-200 space-y-2.5 animate-pop-in">
                <p className="font-bold text-emerald-700 text-sm flex items-center justify-center gap-1.5">
                  <Sparkles className="h-4 w-4" /> {currentQ.explanation}
                </p>
                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="gold-btn w-full rounded-2xl py-2.5 font-display text-base font-bold text-amber-950"
                >
                  {qIdx + 1 < activeUnit.questions.length ? 'Next Quest →' : 'See My Trophy! 🏆'}
                </button>
              </div>
            )}
            {feedback === 'wrong' && (
              <p className="text-xs font-extrabold text-rose-600">Almost! Try the other magic key! 💖</p>
            )}
          </div>
        </div>
      );
    }
  }

  return (
    <div className="space-y-4 pb-6 animate-pop-in">
      <div className="glass-card rounded-3xl p-4">
        <h2 className="font-display text-2xl font-bold text-pink-700">Crystal Grammar Garden</h2>
        <p className="text-sm font-semibold text-slate-600">
          8 fun visual units built for Grade 1–2 superpowers!
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {GRAMMAR_UNITS.map((unit) => {
          const best = progress.grammarScores[unit.id] ?? 0;
          const mastered = best >= 4;
          return (
            <button
              key={unit.id}
              type="button"
              onClick={() => startUnit(unit)}
              className="glass-card flex items-center gap-3.5 rounded-3xl p-4 text-left transition-transform active:scale-[0.98]"
            >
              <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${unit.color} text-3xl shadow-md`}>
                {unit.emoji}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-extrabold text-pink-500 uppercase">Unit {unit.unitNumber}</span>
                  {mastered && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                </div>
                <h3 className="font-display text-base font-bold text-slate-800 truncate">{unit.title}</h3>
                <p className="text-xs font-semibold text-slate-500">
                  {best > 0 ? `Best: ${best}/${unit.questions.length} ⭐` : `${unit.questions.length} quests`}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
