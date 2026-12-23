import { useState } from 'react';
import { CheckCircle2, Lock, Sparkles, Volume2, X } from 'lucide-react';
import confetti from 'canvas-confetti';
import { NATURE_CARDS } from '../data/natureData';
import { NatureBiome, NatureCard, ProgressState } from '../types/app';
import { speakText } from '../utils/speech';
import { playCrystalTap, playGentleTryAgain, playSparkle, playSuccessChime } from '../utils/sound';
import { InteractiveWordText } from '../components/InteractiveWordText';

interface NaturePageProps {
  progress: ProgressState;
  onUnlockCard: (cardId: string, cost: number) => boolean;
  onQuizCard: (cardId: string) => void;
}

const BIOME_TABS: { id: 'all' | NatureBiome; label: string; emoji: string }[] = [
  { id: 'all', label: `All (${NATURE_CARDS.length})`, emoji: '🌈' },
  { id: 'safari', label: 'Farm & Safari', emoji: '🦁' },
  { id: 'snow', label: 'Snow & Ice', emoji: '❄️' },
  { id: 'blossom', label: 'Pink Blossom', emoji: '🌸' },
  { id: 'garden', label: 'Garden', emoji: '🌻' },
  { id: 'ocean', label: 'Ocean', emoji: '🐬' },
];

export function NaturePage({ progress, onUnlockCard, onQuizCard }: NaturePageProps) {
  const [biome, setBiome] = useState<'all' | NatureBiome>('all');
  const [selected, setSelected] = useState<NatureCard | null>(null);
  const [quizPicked, setQuizPicked] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const visible = biome === 'all' ? NATURE_CARDS : NATURE_CARDS.filter((c) => c.biome === biome);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  };

  const handleCardPress = (card: NatureCard) => {
    const unlocked = progress.unlockedNatureCards.includes(card.id);
    if (unlocked) {
      playCrystalTap();
      setSelected(card);
      setQuizPicked(null);
      speakText(card.name);
      return;
    }

    const ok = onUnlockCard(card.id, card.unlockCost);
    if (ok) {
      playSparkle();
      confetti({ particleCount: 50, spread: 65, origin: { y: 0.65 } });
      setSelected(card);
      setQuizPicked(null);
      speakText(`Unlocked! ${card.name}`);
    } else {
      playGentleTryAgain();
      showToast(`Need ${card.unlockCost} 💎 to unlock! Earn more in Phonics or Grammar.`);
    }
  };

  return (
    <div className="space-y-4 pb-6 animate-pop-in">
      {/* Banner */}
      <div className="relative overflow-hidden rounded-3xl shadow-lg">
        <img src="./images/nature-meadow.jpg" alt="Nature Meadow" className="h-36 w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-pink-900/75 via-pink-900/25 to-transparent p-4 flex flex-col justify-end">
          <h2 className="font-display text-2xl font-bold text-white drop-shadow">Nature Discovery Book</h2>
          <p className="text-xs font-bold text-pink-100">
            {progress.unlockedNatureCards.length} / {NATURE_CARDS.length} Flora & Fauna cards unlocked!
          </p>
        </div>
      </div>

      {toast && (
        <div className="rounded-2xl bg-amber-100 border-2 border-amber-300 px-4 py-2 text-center text-xs font-extrabold text-amber-800 animate-pop-in">
          {toast}
        </div>
      )}

      {/* Biome Filter Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {BIOME_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              playCrystalTap();
              setBiome(t.id);
            }}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-extrabold border-2 transition-all ${
              biome === t.id
                ? 'bg-pink-500 border-pink-500 text-white shadow-sm'
                : 'bg-white border-pink-200 text-slate-600'
            }`}
          >
            {t.emoji} {t.label}
          </button>
        ))}
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {visible.map((card) => {
          const unlocked = progress.unlockedNatureCards.includes(card.id);
          const quizzed = progress.quizzedNatureCards.includes(card.id);
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleCardPress(card)}
              className={`relative rounded-3xl p-4 text-center transition-transform active:scale-95 border-2 ${
                unlocked
                  ? 'glass-card border-white'
                  : 'bg-white/60 border-dashed border-pink-200 opacity-90'
              }`}
            >
              {quizzed && (
                <CheckCircle2 className="absolute top-2.5 right-2.5 h-4 w-4 text-emerald-500" />
              )}
              <div className={`text-5xl ${unlocked ? '' : 'grayscale opacity-50'}`}>{card.emoji}</div>
              <h3 className="mt-2 font-display text-sm font-bold text-slate-800 leading-tight">
                {unlocked ? card.name : 'Mystery Card'}
              </h3>
              <p className="mt-0.5 text-[11px] font-bold text-pink-500">{card.category}</p>
              {!unlocked && (
                <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-extrabold text-sky-700">
                  <Lock className="h-3 w-3" /> {card.unlockCost} 💎
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Card Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-pink-950/45 p-4 backdrop-blur-sm">
          <div className="glass-card relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl p-5 animate-pop-in space-y-4">
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-full bg-pink-100 text-pink-600"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="text-center pt-1">
              <div className="text-6xl animate-float">{selected.emoji}</div>
              <h3 className="mt-2 font-display text-2xl font-bold text-pink-700">{selected.name}</h3>
              <p className="text-xs font-extrabold text-sky-600 uppercase tracking-wider">
                {selected.syllables} • {selected.category}
              </p>
            </div>

            {/* Science Facts */}
            <div className="space-y-2">
              {selected.facts.map((fact, idx) => (
                <div key={idx} className="flex items-start gap-2 rounded-2xl bg-pink-50/90 p-3 border border-pink-100">
                  <button
                    type="button"
                    onClick={() => speakText(fact)}
                    className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-pink-600 shadow-sm"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                  <InteractiveWordText text={fact} className="text-sm font-bold text-slate-700" />
                </div>
              ))}
            </div>

            {/* Grammar Spotlight */}
            <div className="rounded-2xl bg-amber-50 p-3.5 border-2 border-amber-200">
              <p className="text-[11px] font-extrabold uppercase text-amber-700 flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5" /> Grammar Spotlight: {selected.grammarSpotlight.label}
              </p>
              <p className="mt-1 font-display text-base font-bold text-slate-800">
                {selected.grammarSpotlight.before}{' '}
                <span className="rounded-lg bg-pink-200 px-1.5 py-0.5 text-pink-900">
                  {selected.grammarSpotlight.highlight}
                </span>{' '}
                {selected.grammarSpotlight.after}
              </p>
            </div>

            {/* Bonus Explorer Quiz */}
            <div className="rounded-2xl bg-sky-50 p-3.5 border border-sky-200 space-y-2">
              <p className="text-xs font-extrabold text-sky-700">Explorer Bonus Quiz (+2⭐):</p>
              <p className="text-sm font-bold text-slate-800">{selected.quiz.question}</p>
              <div className="grid grid-cols-1 gap-1.5">
                {selected.quiz.options.map((opt, idx) => {
                  const isPicked = quizPicked === idx;
                  const isRight = idx === selected.quiz.answerIndex;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        setQuizPicked(idx);
                        if (isRight) {
                          playSuccessChime();
                          confetti({ particleCount: 35, spread: 50, origin: { y: 0.7 } });
                          onQuizCard(selected.id);
                        } else {
                          playGentleTryAgain();
                        }
                      }}
                      className={`rounded-xl border-2 py-2 px-3 text-left text-xs font-extrabold transition-all ${
                        isPicked
                          ? isRight
                            ? 'bg-emerald-100 border-emerald-400 text-emerald-800'
                            : 'bg-rose-100 border-rose-400 text-rose-700'
                          : 'bg-white border-sky-200 text-slate-700 hover:border-pink-300'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
