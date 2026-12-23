import { useState } from 'react';
import { ArrowLeft, BookOpen, CheckCircle2, Sparkles, Volume2, Wand2 } from 'lucide-react';
import confetti from 'canvas-confetti';
import { PHONICS_WORLDS, STORIES } from '../data/phonicsData';
import { PhonicsWord, PhonicsWorld, ProgressState, StoryItem } from '../types/app';
import { speakPhonicsSound, speakText, speakWord } from '../utils/speech';
import { playCrystalTap, playGentleTryAgain, playSparkle, playSuccessChime } from '../utils/sound';
import { InteractiveWordText } from '../components/InteractiveWordText';

interface PhonicsPageProps {
  progress: ProgressState;
  onWordMastered: (wordId: string) => void;
  onStoryCompleted: (storyId: string) => void;
}

export function PhonicsPage({ progress, onWordMastered, onStoryCompleted }: PhonicsPageProps) {
  const [selectedWorld, setSelectedWorld] = useState<PhonicsWorld | null>(null);
  const [wordIdx, setWordIdx] = useState(0);
  const [tappedPhonemes, setTappedPhonemes] = useState<number[]>([]);
  const [magicTransformed, setMagicTransformed] = useState(false);
  const [quizChoices, setQuizChoices] = useState<string[] | null>(null);
  const [quizFeedback, setQuizFeedback] = useState<'correct' | 'wrong' | null>(null);

  const [storiesOpen, setStoriesOpen] = useState(false);
  const [activeStory, setActiveStory] = useState<StoryItem | null>(null);
  const [storyQuizAnswers, setStoryQuizAnswers] = useState<Record<number, number>>({});
  const [storyDone, setStoryDone] = useState(false);

  const openWorld = (world: PhonicsWorld) => {
    playCrystalTap();
    setSelectedWorld(world);
    setWordIdx(0);
    setTappedPhonemes([]);
    setMagicTransformed(false);
    setQuizChoices(null);
    setQuizFeedback(null);
  };

  const currentWord: PhonicsWord | null = selectedWorld ? selectedWorld.words[wordIdx] : null;

  const handleTapPhoneme = (ph: string, idx: number) => {
    playCrystalTap();
    speakPhonicsSound(ph);
    setTappedPhonemes((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
  };

  const handleBlendAll = () => {
    if (!currentWord) return;
    playSparkle();
    speakWord(currentWord.word, false);
    setTappedPhonemes(currentWord.phonemes.map((_, i) => i));
    // Build a quick 3-option sound check
    if (selectedWorld) {
      const others = selectedWorld.words
        .filter((w) => w.id !== currentWord.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 2)
        .map((w) => w.word);
      setQuizChoices([currentWord.word, ...others].sort(() => Math.random() - 0.5));
      setQuizFeedback(null);
    }
  };

  const handleQuizAnswer = (picked: string) => {
    if (!currentWord) return;
    if (picked === currentWord.word) {
      playSuccessChime();
      setQuizFeedback('correct');
      confetti({ particleCount: 35, spread: 55, origin: { y: 0.7 } });
      onWordMastered(currentWord.id);
    } else {
      playGentleTryAgain();
      setQuizFeedback('wrong');
      speakWord(currentWord.word, true);
    }
  };

  const handleNextWord = () => {
    if (!selectedWorld) return;
    playCrystalTap();
    if (wordIdx + 1 < selectedWorld.words.length) {
      setWordIdx(wordIdx + 1);
      setTappedPhonemes([]);
      setMagicTransformed(false);
      setQuizChoices(null);
      setQuizFeedback(null);
    } else {
      setSelectedWorld(null);
    }
  };

  // --- STORY READER VIEW ---
  if (activeStory) {
    const allAnswered = activeStory.questions.every((_, i) => storyQuizAnswers[i] !== undefined);
    const allCorrect = activeStory.questions.every((q, i) => storyQuizAnswers[i] === q.answerIndex);

    return (
      <div className="space-y-4 pb-6 animate-pop-in">
        <button
          type="button"
          onClick={() => {
            playCrystalTap();
            setActiveStory(null);
            setStoryQuizAnswers({});
            setStoryDone(false);
          }}
          className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-pink-600 shadow-sm border border-pink-200"
        >
          <ArrowLeft className="h-4 w-4" /> All Stories
        </button>

        <div className={`glass-card rounded-3xl p-5 bg-gradient-to-br ${activeStory.themeColor}`}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-extrabold text-pink-600">
                Tap any word to hear it!
              </span>
              <h2 className="mt-1 font-display text-2xl font-bold text-slate-800">
                {activeStory.emoji} {activeStory.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => speakText(activeStory.lines.join(' '))}
              className="pink-btn flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white"
              aria-label="Read whole story"
            >
              <Volume2 className="h-6 w-6" />
            </button>
          </div>

          <div className="mt-4 space-y-2.5">
            {activeStory.lines.map((line, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2 rounded-2xl bg-white/90 p-3 shadow-sm border border-white"
              >
                <button
                  type="button"
                  onClick={() => {
                    playCrystalTap();
                    speakText(line);
                  }}
                  className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-pink-100 text-pink-600 active:scale-95"
                  aria-label="Read line"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
                <InteractiveWordText
                  text={line}
                  className="text-base sm:text-lg font-bold text-slate-800 leading-snug"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Comprehension Questions */}
        <div className="glass-card rounded-3xl p-5 space-y-4">
          <h3 className="font-display text-lg font-bold text-pink-700 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-500" /> Story Check
          </h3>
          {activeStory.questions.map((q, qi) => (
            <div key={qi} className="space-y-2">
              <p className="font-bold text-slate-800 text-sm sm:text-base">{qi + 1}. {q.question}</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {q.options.map((opt, oi) => {
                  const picked = storyQuizAnswers[qi] === oi;
                  const isCorrect = oi === q.answerIndex;
                  return (
                    <button
                      key={oi}
                      type="button"
                      onClick={() => {
                        if (isCorrect) {
                          playSuccessChime();
                        } else {
                          playGentleTryAgain();
                        }
                        setStoryQuizAnswers((prev) => ({ ...prev, [qi]: oi }));
                      }}
                      className={`rounded-2xl border-2 px-3 py-2.5 text-sm font-extrabold transition-all ${
                        picked
                          ? isCorrect
                            ? 'bg-emerald-100 border-emerald-400 text-emerald-800'
                            : 'bg-rose-100 border-rose-400 text-rose-700'
                          : 'bg-white border-pink-100 text-slate-700 hover:border-pink-300'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {allAnswered && allCorrect && !storyDone && (
            <button
              type="button"
              onClick={() => {
                playSuccessChime();
                confetti({ particleCount: 70, spread: 70, origin: { y: 0.65 } });
                onStoryCompleted(activeStory.id);
                setStoryDone(true);
              }}
              className="gold-btn w-full rounded-2xl py-3 font-display text-base font-bold text-amber-950"
            >
              Finish Story & Earn +3⭐ +8💎!
            </button>
          )}
          {storyDone && (
            <p className="text-center font-display text-base font-bold text-emerald-600">
              Yay! Story badge earned! 🎉
            </p>
          )}
        </div>
      </div>
    );
  }

  // --- STORIES LIST VIEW ---
  if (storiesOpen) {
    return (
      <div className="space-y-4 pb-6 animate-pop-in">
        <button
          type="button"
          onClick={() => {
            playCrystalTap();
            setStoriesOpen(false);
          }}
          className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-pink-600 shadow-sm border border-pink-200"
        >
          <ArrowLeft className="h-4 w-4" /> Phonics Worlds
        </button>
        <div className="glass-card rounded-3xl p-4">
          <h2 className="font-display text-2xl font-bold text-pink-700">Enchanted Mini-Stories</h2>
          <p className="text-sm font-semibold text-slate-600">Read aloud & tap any word you want to hear!</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {STORIES.map((story) => {
            const done = progress.completedStories.includes(story.id);
            return (
              <button
                key={story.id}
                type="button"
                onClick={() => {
                  playCrystalTap();
                  setActiveStory(story);
                  setStoryQuizAnswers({});
                  setStoryDone(done);
                }}
                className={`glass-card flex items-center gap-3 rounded-3xl p-4 text-left transition-transform active:scale-[0.98] bg-gradient-to-br ${story.themeColor}`}
              >
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white text-3xl shadow-sm">
                  {story.emoji}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-lg font-bold text-slate-800 truncate">{story.title}</h3>
                  <p className="text-xs font-bold text-slate-600">{story.lines.length} short lines • 2 quiz</p>
                </div>
                {done && <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-500" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // --- PHONICS BLENDER VIEW ---
  if (selectedWorld && currentWord) {
    const mastered = progress.completedPhonicsWords.includes(currentWord.id);
    const hasMagicE = Boolean(currentWord.magicEPair);
    const displayWord = hasMagicE && !magicTransformed ? currentWord.magicEPair!.shortWord : currentWord.word;
    const displayEmoji = hasMagicE && !magicTransformed ? currentWord.magicEPair!.shortEmoji : currentWord.emoji;
    const displayPhonemes = hasMagicE && !magicTransformed ? currentWord.magicEPair!.shortPhonemes : currentWord.phonemes;
    const displaySentence = hasMagicE && !magicTransformed ? currentWord.magicEPair!.shortSentence : currentWord.sentence;

    return (
      <div className="space-y-4 pb-6 animate-pop-in">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              playCrystalTap();
              setSelectedWorld(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-pink-600 shadow-sm border border-pink-200"
          >
            <ArrowLeft className="h-4 w-4" /> Worlds
          </button>
          <span className="rounded-full bg-pink-100 px-3 py-1 text-xs font-extrabold text-pink-700">
            {wordIdx + 1} / {selectedWorld.words.length}
          </span>
        </div>

        <div className="glass-card rounded-3xl p-5 text-center space-y-4">
          <div className="flex items-center justify-center gap-2">
            <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-extrabold text-sky-700">
              {selectedWorld.title}
            </span>
            {mastered && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" /> Read!
              </span>
            )}
          </div>

          <div className="text-7xl drop-shadow-sm animate-float">{displayEmoji}</div>

          {/* Interactive Magic E Wand button */}
          {hasMagicE && (
            <button
              type="button"
              onClick={() => {
                playSparkle();
                const next = !magicTransformed;
                setMagicTransformed(next);
                speakWord(next ? currentWord.word : currentWord.magicEPair!.shortWord, true);
              }}
              className={`mx-auto inline-flex items-center gap-2 rounded-full px-5 py-2 font-display text-sm font-bold shadow-md transition-all active:scale-95 ${
                magicTransformed
                  ? 'bg-gradient-to-r from-fuchsia-500 to-pink-500 text-white'
                  : 'bg-gradient-to-r from-amber-300 to-pink-300 text-pink-900 animate-pulse-glow'
              }`}
            >
              <Wand2 className="h-4 w-4" />
              {magicTransformed ? 'Back to Short Word' : 'Tap Magic E Wand (+e)!'}
            </button>
          )}

          {/* Phoneme Crystals */}
          <div>
            <p className="text-xs font-bold text-slate-500 mb-2">Tap each sound crystal, then blend!</p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {displayPhonemes.map((ph, idx) => {
                const isSilentE = hasMagicE && magicTransformed && ph === 'e' && idx === displayPhonemes.length - 1;
                const active = tappedPhonemes.includes(idx);
                return (
                  <button
                    key={`${ph}-${idx}`}
                    type="button"
                    onClick={() => handleTapPhoneme(isSilentE ? '' : ph, idx)}
                    className={`min-w-[60px] rounded-2xl px-4 py-3 font-display text-3xl font-bold border-2 shadow-md transition-all active:scale-95 ${
                      isSilentE
                        ? 'bg-gradient-to-b from-amber-100 to-pink-100 border-amber-400 text-pink-600'
                        : active
                        ? 'bg-gradient-to-b from-pink-400 to-rose-500 border-pink-600 text-white scale-105'
                        : 'bg-gradient-to-b from-white to-sky-50 border-sky-200 text-slate-800 hover:border-pink-300'
                    }`}
                  >
                    {ph}
                    {isSilentE && <span className="block text-[9px] uppercase tracking-wide text-amber-700">silent</span>}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-xs font-bold text-pink-600">💡 {currentWord.hint}</p>

          {/* Listen & Blend Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={handleBlendAll}
              className="pink-btn inline-flex items-center gap-2 rounded-2xl px-6 py-3 font-display text-base font-bold text-white"
            >
              <Sparkles className="h-5 w-5" /> Blend: {displayWord}!
            </button>
            <button
              type="button"
              onClick={() => {
                playCrystalTap();
                speakWord(displayWord, true);
              }}
              className="ice-btn inline-flex items-center gap-1.5 rounded-2xl px-4 py-3 font-display text-sm font-bold text-white"
            >
              <Volume2 className="h-4 w-4" /> Slow
            </button>
          </div>

          {/* Example Sentence */}
          <div className="rounded-2xl bg-pink-50/90 p-3.5 border border-pink-100">
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => speakText(displaySentence)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-pink-600 shadow-sm"
                aria-label="Hear sentence"
              >
                <Volume2 className="h-4 w-4" />
              </button>
              <InteractiveWordText
                text={displaySentence}
                highlightToken={displayWord}
                className="text-base font-bold text-slate-700 justify-center"
              />
            </div>
          </div>

          {/* Mini Sound Quiz after blending */}
          {quizChoices && (
            <div className="rounded-2xl bg-amber-50 p-4 border-2 border-amber-200 space-y-2.5 animate-pop-in">
              <p className="font-display text-sm font-bold text-amber-800">
                Which word matches {currentWord.emoji}?
              </p>
              <div className="grid grid-cols-3 gap-2">
                {quizChoices.map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    onClick={() => handleQuizAnswer(choice)}
                    className={`rounded-2xl border-2 py-2.5 font-display text-lg font-bold transition-all active:scale-95 ${
                      quizFeedback === 'correct' && choice === currentWord.word
                        ? 'bg-emerald-400 border-emerald-600 text-white'
                        : 'bg-white border-amber-300 text-slate-800 hover:bg-amber-100'
                    }`}
                  >
                    {choice}
                  </button>
                ))}
              </div>
              {quizFeedback === 'correct' && (
                <button
                  type="button"
                  onClick={handleNextWord}
                  className="gold-btn mt-1 w-full rounded-2xl py-2.5 font-display text-base font-bold text-amber-950"
                >
                  {wordIdx + 1 < selectedWorld.words.length ? 'Next Magic Word →' : 'Finish World! 🎉'}
                </button>
              )}
              {quizFeedback === 'wrong' && (
                <p className="text-xs font-extrabold text-rose-600">Listen gently and try again! 💖</p>
              )}
            </div>
          )}

          {!quizChoices && (
            <button
              type="button"
              onClick={handleNextWord}
              className="text-xs font-extrabold text-slate-400 underline underline-offset-2"
            >
              Skip to next word
            </button>
          )}
        </div>
      </div>
    );
  }

  // --- WORLD MAP VIEW ---
  return (
    <div className="space-y-4 pb-6 animate-pop-in">
      <div className="glass-card rounded-3xl p-4">
        <h2 className="font-display text-2xl font-bold text-pink-700">Phonics & Reading Bridge</h2>
        <p className="text-sm font-semibold text-slate-600">
          Turn words you already speak into words you can read!
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {PHONICS_WORLDS.map((world) => {
          const doneCount = world.words.filter((w) => progress.completedPhonicsWords.includes(w.id)).length;
          const pct = Math.round((doneCount / world.words.length) * 100);
          return (
            <button
              key={world.id}
              type="button"
              onClick={() => openWorld(world)}
              className={`relative overflow-hidden rounded-3xl p-4 text-left text-white shadow-lg transition-transform active:scale-[0.98] bg-gradient-to-r ${world.gradient}`}
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/25 text-3xl backdrop-blur-sm">
                  {world.emoji}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide">
                      {world.badge}
                    </span>
                    <span className="text-xs font-extrabold">{doneCount}/{world.words.length}</span>
                  </div>
                  <h3 className="mt-1 font-display text-xl font-bold leading-tight">{world.title}</h3>
                  <p className="text-xs font-semibold text-white/95">{world.subtitle}</p>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/30">
                    <div className="h-full rounded-full bg-white transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              </div>
            </button>
          );
        })}

        {/* World 6: Mini-Stories */}
        <button
          type="button"
          onClick={() => {
            playCrystalTap();
            setStoriesOpen(true);
          }}
          className="relative overflow-hidden rounded-3xl p-4 text-left text-white shadow-lg transition-transform active:scale-[0.98] bg-gradient-to-r from-rose-400 via-pink-500 to-amber-400"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/25 text-3xl backdrop-blur-sm">
              <BookOpen className="h-7 w-7 text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide">
                  Stories
                </span>
                <span className="text-xs font-extrabold">{progress.completedStories.length}/{STORIES.length}</span>
              </div>
              <h3 className="mt-1 font-display text-xl font-bold leading-tight">Enchanted Mini-Stories</h3>
              <p className="text-xs font-semibold text-white/95">{STORIES.length} short Elsa, family & nature stories with audio</p>
            </div>
          </div>
        </button>
      </div>
    </div>
  );
}
