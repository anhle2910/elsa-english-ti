import { useCallback, useEffect, useState } from 'react';
import { BookOpen, Gamepad2, Home, Lock, Music, Sparkles, Sprout, Volume2 } from 'lucide-react';
import confetti from 'canvas-confetti';
import { AppTab, ProgressState } from './types/app';
import { loadProgress, resetProgress, saveProgress } from './utils/storage';
import { setDefaultSpeechRate } from './utils/speech';
import { playCrystalTap, playSuccessChime, unlockAudio } from './utils/sound';
import { FloatingMagic } from './components/FloatingMagic';
import { PwaBanner } from './components/PwaBanner';
import { ParentCornerModal } from './components/ParentCornerModal';
import { EyeRestOverlay } from './components/EyeRestOverlay';
import { HomePage } from './pages/HomePage';
import { PhonicsPage } from './pages/PhonicsPage';
import { SpellChatPage } from './pages/SpellChatPage';
import { GrammarPage } from './pages/GrammarPage';
import { NaturePage } from './pages/NaturePage';
import { MusicStagePage } from './pages/MusicStagePage';
import { GamesPage } from './pages/GamesPage';

export default function App() {
  const [tab, setTab] = useState<AppTab>('home');
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress());
  const [parentOpen, setParentOpen] = useState(false);
  const [extraMinutesGranted, setExtraMinutesGranted] = useState(0);
  const [pwaUpdateReady, setPwaUpdateReady] = useState(false);

  useEffect(() => {
    const onUpdate = () => setPwaUpdateReady(true);
    window.addEventListener('elsa-pwa-update-ready', onUpdate);
    return () => window.removeEventListener('elsa-pwa-update-ready', onUpdate);
  }, []);

  // Sync speech rate and persist progress
  useEffect(() => {
    setDefaultSpeechRate(progress.profile.ttsRate);
    saveProgress(progress);
  }, [progress]);

  // Daily play timer (ticks every 10 seconds when visible)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setProgress((prev) => ({
          ...prev,
          dailyPlaySeconds: prev.dailyPlaySeconds + 10,
        }));
      }
    }, 10000);
    return () => window.clearInterval(id);
  }, []);

  // Unlock Web Audio on first user touch/click
  useEffect(() => {
    const handler = () => {
      unlockAudio();
      window.removeEventListener('pointerdown', handler);
    };
    window.addEventListener('pointerdown', handler, { passive: true });
    return () => window.removeEventListener('pointerdown', handler);
  }, []);

  const updateProfile = useCallback((patch: Partial<ProgressState['profile']>) => {
    setProgress((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
  }, []);

  const handleWordMastered = useCallback((wordId: string) => {
    setProgress((prev) => {
      const already = prev.completedPhonicsWords.includes(wordId);
      return {
        ...prev,
        stars: prev.stars + (already ? 0 : 1),
        crystals: prev.crystals + (already ? 1 : 3),
        completedPhonicsWords: already ? prev.completedPhonicsWords : [...prev.completedPhonicsWords, wordId],
        activityCounts: {
          ...prev.activityCounts,
          phonics: prev.activityCounts.phonics + 1,
        },
        dailyQuests: {
          ...prev.dailyQuests,
          phonicsDone: prev.dailyQuests.phonicsDone + 1,
        },
      };
    });
  }, []);

  const handleStoryCompleted = useCallback((storyId: string) => {
    setProgress((prev) => {
      const already = prev.completedStories.includes(storyId);
      return {
        ...prev,
        stars: prev.stars + (already ? 1 : 3),
        crystals: prev.crystals + (already ? 2 : 8),
        completedStories: already ? prev.completedStories : [...prev.completedStories, storyId],
        activityCounts: {
          ...prev.activityCounts,
          phonics: prev.activityCounts.phonics + 1,
        },
        dailyQuests: {
          ...prev.dailyQuests,
          phonicsDone: prev.dailyQuests.phonicsDone + 2,
        },
      };
    });
  }, []);

  const handleWordSpelled = useCallback((wordId: string) => {
    setProgress((prev) => {
      const already = prev.spelledWords.includes(wordId);
      return {
        ...prev,
        stars: prev.stars + (already ? 0 : 1),
        crystals: prev.crystals + (already ? 1 : 4),
        spelledWords: already ? prev.spelledWords : [...prev.spelledWords, wordId],
        activityCounts: {
          ...prev.activityCounts,
          spellchat: prev.activityCounts.spellchat + 1,
        },
        dailyQuests: {
          ...prev.dailyQuests,
          phonicsDone: prev.dailyQuests.phonicsDone + 1,
        },
      };
    });
  }, []);

  const handleChatCompleted = useCallback((chatId: string) => {
    setProgress((prev) => {
      const already = prev.completedChats.includes(chatId);
      return {
        ...prev,
        stars: prev.stars + (already ? 1 : 2),
        crystals: prev.crystals + (already ? 2 : 6),
        completedChats: already ? prev.completedChats : [...prev.completedChats, chatId],
        activityCounts: {
          ...prev.activityCounts,
          spellchat: prev.activityCounts.spellchat + 1,
        },
      };
    });
  }, []);

  const handleGrammarCompleted = useCallback((unitId: string, score: number) => {
    setProgress((prev) => {
      const best = Math.max(prev.grammarScores[unitId] ?? 0, score);
      return {
        ...prev,
        stars: prev.stars + Math.max(2, Math.round(score / 2)),
        crystals: prev.crystals + score * 2,
        grammarScores: { ...prev.grammarScores, [unitId]: best },
        activityCounts: {
          ...prev.activityCounts,
          grammar: prev.activityCounts.grammar + 1,
        },
        dailyQuests: {
          ...prev.dailyQuests,
          grammarDone: prev.dailyQuests.grammarDone + 1,
        },
      };
    });
  }, []);

  const handleUnlockNatureCard = useCallback(
    (cardId: string, cost: number): boolean => {
      if (progress.crystals < cost) return false;
      setProgress((prev) => {
        if (prev.unlockedNatureCards.includes(cardId) || prev.crystals < cost) return prev;
        return {
          ...prev,
          crystals: prev.crystals - cost,
          unlockedNatureCards: [...prev.unlockedNatureCards, cardId],
          dailyQuests: {
            ...prev.dailyQuests,
            natureOrSongDone: prev.dailyQuests.natureOrSongDone + 1,
          },
        };
      });
      return true;
    },
    [progress.crystals]
  );

  const handleQuizNatureCard = useCallback((cardId: string) => {
    setProgress((prev) => {
      const already = prev.quizzedNatureCards.includes(cardId);
      return {
        ...prev,
        stars: prev.stars + (already ? 0 : 2),
        crystals: prev.crystals + (already ? 1 : 3),
        quizzedNatureCards: already ? prev.quizzedNatureCards : [...prev.quizzedNatureCards, cardId],
        activityCounts: {
          ...prev.activityCounts,
          nature: prev.activityCounts.nature + 1,
        },
        dailyQuests: {
          ...prev.dailyQuests,
          natureOrSongDone: prev.dailyQuests.natureOrSongDone + 1,
        },
      };
    });
  }, []);

  const handleSongMastered = useCallback((songId: string) => {
    setProgress((prev) => {
      const already = prev.masteredSongs.includes(songId);
      return {
        ...prev,
        stars: prev.stars + (already ? 1 : 3),
        crystals: prev.crystals + (already ? 3 : 8),
        masteredSongs: already ? prev.masteredSongs : [...prev.masteredSongs, songId],
        activityCounts: {
          ...prev.activityCounts,
          music: prev.activityCounts.music + 1,
        },
        dailyQuests: {
          ...prev.dailyQuests,
          natureOrSongDone: prev.dailyQuests.natureOrSongDone + 1,
        },
      };
    });
  }, []);

  const handleClaimDaily = useCallback(() => {
    playSuccessChime();
    confetti({ particleCount: 90, spread: 80, origin: { y: 0.55 } });
    setProgress((prev) => ({
      ...prev,
      stars: prev.stars + 3,
      crystals: prev.crystals + 10,
      dailyQuests: { ...prev.dailyQuests, claimed: true },
    }));
  }, []);

  const handleGameComplete = useCallback(
    (game: 'speak' | 'catcher' | 'memory' | 'speedPop', metric: number, stars: number, crystals: number) => {
      setProgress((prev) => {
        const nextScores = { ...prev.gameHighScores };
        if (game === 'catcher') nextScores.catcher = Math.max(nextScores.catcher, metric);
        if (game === 'speedPop') nextScores.speedPop = Math.max(nextScores.speedPop, metric);
        if (game === 'memory') {
          nextScores.memoryBestMoves =
            nextScores.memoryBestMoves === 0 ? metric : Math.min(nextScores.memoryBestMoves, metric);
        }
        const firstTimeBonus = prev.activityCounts[game] === 0 ? 2 : 0;
        return {
          ...prev,
          stars: prev.stars + stars + firstTimeBonus,
          crystals: prev.crystals + crystals,
          gamesPlayed: prev.gamesPlayed + 1,
          activityCounts: {
            ...prev.activityCounts,
            [game]: prev.activityCounts[game] + 1,
          },
          gameHighScores: nextScores,
        };
      });
    },
    []
  );

  const handleBuyOrEquipAccessory = useCallback(
    (id: string, cost: number): boolean => {
      const owned = progress.unlockedAccessories.includes(id);
      if (!owned && progress.crystals < cost) return false;
      setProgress((prev) => {
        const alreadyOwned = prev.unlockedAccessories.includes(id);
        if (!alreadyOwned && prev.crystals < cost) return prev;
        return {
          ...prev,
          crystals: alreadyOwned ? prev.crystals : prev.crystals - cost,
          unlockedAccessories: alreadyOwned ? prev.unlockedAccessories : [...prev.unlockedAccessories, id],
          equippedAccessory: id,
        };
      });
      return true;
    },
    [progress.crystals, progress.unlockedAccessories]
  );

  const handleReset = useCallback(() => {
    setProgress(resetProgress());
    setExtraMinutesGranted(0);
  }, []);

  const limitMinutes = progress.profile.dailyLimitMinutes;
  const isEyeRestDue =
    limitMinutes > 0 && progress.dailyPlaySeconds >= (limitMinutes + extraMinutesGranted) * 60;

  const navItems: { id: AppTab; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'Home', icon: <Home className="h-5 w-5" /> },
    { id: 'phonics', label: 'Read', icon: <BookOpen className="h-5 w-5" /> },
    { id: 'games', label: 'Play', icon: <Gamepad2 className="h-5 w-5" /> },
    { id: 'grammar', label: 'Grammar', icon: <Sparkles className="h-5 w-5" /> },
    { id: 'nature', label: 'Nature', icon: <Sprout className="h-5 w-5" /> },
    { id: 'music', label: 'Stage', icon: <Music className="h-5 w-5" /> },
  ];

  const cycleSpeechSpeed = () => {
    playCrystalTap();
    const order: (0.72 | 0.88 | 1.0)[] = [0.72, 0.88, 1.0];
    const next = order[(order.indexOf(progress.profile.ttsRate) + 1) % order.length];
    updateProfile({ ttsRate: next });
  };

  return (
    <div className="relative min-h-screen flex flex-col">
      <FloatingMagic />

      {/* Top Header Bar */}
      <header className="sticky top-0 z-30 safe-top px-3 pb-2">
        <div className="mx-auto max-w-2xl glass-card flex items-center justify-between gap-2 rounded-3xl px-3.5 py-2">
          <button
            type="button"
            onClick={() => setTab('home')}
            className="flex items-center gap-2 min-w-0"
          >
            <img
              src="./images/app-icon.png"
              alt="Logo"
              className="h-9 w-9 rounded-2xl object-cover shadow-sm"
            />
            <span className="hidden sm:inline font-display text-sm font-bold text-pink-700 truncate">
              Elsa & Tí
            </span>
          </button>

          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-700">
              ⭐ {progress.stars}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-1 text-xs font-extrabold text-sky-700">
              💎 {progress.crystals}
            </span>
            <button
              type="button"
              onClick={cycleSpeechSpeed}
              className="inline-flex items-center gap-1 rounded-full bg-pink-100 px-2.5 py-1 text-[11px] font-extrabold text-pink-700 active:scale-95"
              title="Voice speed"
            >
              <Volume2 className="h-3.5 w-3.5" />
              {progress.profile.ttsRate === 0.72 ? 'Slow' : progress.profile.ttsRate === 0.88 ? '0.9x' : '1x'}
            </button>
            <button
              type="button"
              onClick={() => {
                playCrystalTap();
                setParentOpen(true);
              }}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-pink-600 border border-pink-200 shadow-sm active:scale-95"
              aria-label="Parent Corner"
            >
              <Lock className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 mx-auto w-full max-w-2xl px-3.5 pt-2 pb-24">
        <PwaBanner updateReady={pwaUpdateReady} />
        {tab === 'home' && (
          <HomePage progress={progress} onNavigate={setTab} onClaimDaily={handleClaimDaily} />
        )}
        {tab === 'phonics' && (
          <PhonicsPage
            progress={progress}
            onWordMastered={handleWordMastered}
            onStoryCompleted={handleStoryCompleted}
          />
        )}
        {tab === 'spellchat' && (
          <SpellChatPage
            progress={progress}
            onWordSpelled={handleWordSpelled}
            onChatCompleted={handleChatCompleted}
          />
        )}
        {tab === 'games' && (
          <GamesPage
            progress={progress}
            onGameComplete={handleGameComplete}
            onBuyOrEquipAccessory={handleBuyOrEquipAccessory}
          />
        )}
        {tab === 'grammar' && (
          <GrammarPage progress={progress} onUnitCompleted={handleGrammarCompleted} />
        )}
        {tab === 'nature' && (
          <NaturePage
            progress={progress}
            onUnlockCard={handleUnlockNatureCard}
            onQuizCard={handleQuizNatureCard}
          />
        )}
        {tab === 'music' && (
          <MusicStagePage progress={progress} onSongMastered={handleSongMastered} />
        )}
      </main>

      {/* Bottom Navigation Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-30 safe-bottom px-3 pt-1">
        <div className="mx-auto max-w-2xl glass-card grid grid-cols-6 gap-1 rounded-3xl p-1.5">
          {navItems.map((item) => {
            const active = tab === item.id || (item.id === 'phonics' && tab === 'spellchat');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  playCrystalTap();
                  setTab(item.id);
                }}
                className={`flex flex-col items-center justify-center rounded-2xl py-2 transition-all active:scale-95 ${
                  active
                    ? 'bg-gradient-to-br from-pink-500 to-fuchsia-500 text-white shadow-md'
                    : 'text-slate-500 hover:bg-pink-50'
                }`}
              >
                {item.icon}
                <span className="mt-0.5 text-[10px] font-extrabold">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Parent Corner Modal */}
      <ParentCornerModal
        open={parentOpen}
        progress={progress}
        onClose={() => setParentOpen(false)}
        onUpdateProfile={updateProfile}
        onReset={handleReset}
      />

      {/* Eye Rest Overlay */}
      <EyeRestOverlay
        open={isEyeRestDue && !parentOpen}
        childName={progress.profile.childName}
        onUnlockMore={() => setExtraMinutesGranted((m) => m + 15)}
      />
    </div>
  );
}
