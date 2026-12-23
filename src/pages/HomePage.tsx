import { Award, BookOpen, CheckCircle2, Gamepad2, MessageCircleHeart, Music, Sparkles, Sprout, Volume2 } from 'lucide-react';
import { AppTab, ProgressState } from '../types/app';
import { speakText } from '../utils/speech';
import { playCrystalTap, playSparkle } from '../utils/sound';
import { computeLevelInfo, CRYSTAL_ACCESSORIES, getGameStats } from '../utils/gamification';
import { PHONICS_WORLDS, STORIES } from '../data/phonicsData';
import { GRAMMAR_UNITS } from '../data/grammarData';
import { NATURE_CARDS } from '../data/natureData';
import { SONGS } from '../data/songsData';

interface HomePageProps {
  progress: ProgressState;
  onNavigate: (tab: AppTab) => void;
  onClaimDaily: () => void;
}

export function HomePage({ progress, onNavigate, onClaimDaily }: HomePageProps) {
  const { profile, dailyQuests } = progress;
  const levelInfo = computeLevelInfo(progress);
  const gameStats = getGameStats(progress);
  const equippedItem =
    CRYSTAL_ACCESSORIES.find((a) => a.id === progress.equippedAccessory) ?? CRYSTAL_ACCESSORIES[0];
  const totalPhonics = PHONICS_WORLDS.reduce((acc, w) => acc + w.words.length, 0);
  const grammarDone = GRAMMAR_UNITS.filter((u) => (progress.grammarScores[u.id] ?? 0) >= 4).length;

  const questComplete =
    dailyQuests.phonicsDone >= 3 &&
    dailyQuests.grammarDone >= 1 &&
    dailyQuests.natureOrSongDone >= 1;

  const handleGreet = () => {
    playSparkle();
    speakText(
      'Hello little star! Welcome to my Pink Ice Palace! Are you ready to read, chat, and shine like a Golden star?'
    );
  };

  const portals: {
    id: AppTab;
    title: string;
    subtitle: string;
    badge: string;
    emoji: string;
    gradient: string;
    icon: React.ReactNode;
    image?: string;
  }[] = [
    {
      id: 'phonics',
      title: 'Phonics & Stories',
      subtitle: `${progress.completedPhonicsWords.length}/${totalPhonics} words • ${progress.completedStories.length}/${STORIES.length} stories`,
      badge: 'Read',
      emoji: '🪄',
      gradient: 'from-pink-400 via-rose-400 to-fuchsia-400',
      icon: <BookOpen className="h-5 w-5" />,
    },
    {
      id: 'spellchat',
      title: 'Spell & Princess Chat',
      subtitle: 'Messenger typing & Crystal Speller',
      badge: 'Type & Chat',
      emoji: '💬',
      gradient: 'from-fuchsia-400 via-pink-400 to-sky-400',
      icon: <MessageCircleHeart className="h-5 w-5" />,
    },
    {
      id: 'grammar',
      title: 'Grammar Garden',
      subtitle: `${grammarDone}/${GRAMMAR_UNITS.length} units mastered`,
      badge: 'Build Sentences',
      emoji: '🌷',
      gradient: 'from-purple-400 via-violet-400 to-pink-400',
      icon: <Sparkles className="h-5 w-5" />,
    },
    {
      id: 'nature',
      title: 'Nature Discovery',
      subtitle: `${progress.unlockedNatureCards.length}/${NATURE_CARDS.length} Flora & Fauna cards`,
      badge: 'Explore',
      emoji: '🦋',
      gradient: 'from-emerald-400 via-teal-400 to-sky-400',
      icon: <Sprout className="h-5 w-5" />,
      image: './images/nature-meadow.jpg',
    },
    {
      id: 'games',
      title: 'Elsa’s Fun Arcade',
      subtitle: 'Speak & Shine 🎤, Catcher, Memory & Speed Pop!',
      badge: 'Mini-Games & Shop',
      emoji: '🎮',
      gradient: 'from-cyan-400 via-sky-400 to-pink-400',
      icon: <Gamepad2 className="h-5 w-5" />,
    },
    {
      id: 'music',
      title: 'Golden Star Stage',
      subtitle: `${progress.masteredSongs.length}/${SONGS.length} sing-along songs`,
      badge: 'Sing & Rhythm',
      emoji: '🎤',
      gradient: 'from-amber-400 via-yellow-400 to-pink-400',
      icon: <Music className="h-5 w-5" />,
      image: './images/golden-stage.jpg',
    },
  ];

  return (
    <div className="space-y-4 pb-6 animate-pop-in">
      {/* Hero Banner with Queen Elsa */}
      <div className="glass-card relative overflow-hidden rounded-3xl p-4 sm:p-5 border-sky-100">
        <div className="pointer-events-none absolute -top-10 -right-10 h-36 w-36 rounded-full bg-sky-200/60 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-pink-200/60 blur-2xl" />
        <div className="relative flex items-center gap-4">
          <button
            type="button"
            onClick={handleGreet}
            className="shrink-0 focus:outline-none active:scale-95 transition-transform"
            aria-label="Hear Queen Elsa greeting"
          >
            <img
              src="./images/elsa-queen.png"
              alt="Queen Elsa"
              className="h-24 w-24 sm:h-28 sm:w-28 rounded-3xl object-cover ring-4 ring-white shadow-lg animate-float"
            />
            <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-extrabold text-pink-600 shadow-sm">
              {equippedItem.emoji} {equippedItem.name}
            </span>
          </button>
          <div className="min-w-0 flex-1">
            <div className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-sky-100 to-pink-100 px-3 py-1 text-[11px] font-extrabold text-sky-700 border border-white">
              <span>❄️</span> Elsa’s Pink Ice Palace • Grade 1 Tràng An
            </div>
            <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold leading-tight text-pink-700">
              Hi, {profile.childName}! ✨
            </h1>
            <p className="text-xs font-extrabold text-sky-600">
              {profile.fullName} • Hanoi 🌸
            </p>
            <p className="mt-0.5 text-sm font-semibold text-slate-600">
              Ready to read, chat, and shine like a golden star?
            </p>
            <button
              type="button"
              onClick={handleGreet}
              className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-extrabold text-sky-700 border-2 border-sky-200 shadow-sm active:scale-95"
            >
              <Volume2 className="h-3.5 w-3.5" /> Hear Queen Elsa
            </button>
          </div>
        </div>
        {/* Level & XP Progress Bar */}
        <div className="relative mt-3.5 rounded-2xl bg-white/75 px-3.5 py-2.5 border border-white">
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="text-pink-700">
              {levelInfo.emoji} Lv.{levelInfo.level}: {levelInfo.title}
            </span>
            <span className="text-sky-700">
              {levelInfo.xp} / {levelInfo.nextLevelXp} XP
            </span>
          </div>
          <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-pink-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-pink-500 via-fuchsia-400 to-sky-400 transition-all duration-500"
              style={{ width: `${levelInfo.progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* New Game / Discovery Nudge */}
      <button
        type="button"
        onClick={() => {
          playCrystalTap();
          onNavigate('games');
        }}
        className="w-full text-left rounded-3xl bg-gradient-to-r from-pink-500 via-fuchsia-500 to-sky-400 p-4 text-white shadow-lg active:scale-[0.98] transition-transform"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-300 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-950 uppercase">
              {gameStats.unplayedCount > 0 ? `🆕 ${gameStats.unplayedCount} New Games Waiting!` : '🌟 Try This Next!'}
            </span>
            <h2 className="mt-1 font-display text-lg font-bold truncate">
              {gameStats.recommended.emoji} Try {gameStats.recommended.title}
            </h2>
            <p className="text-xs font-semibold text-white/95">
              {gameStats.recommended.isNew
                ? 'First-time bonus: +2 Extra Stars ⭐!'
                : `Played ${gameStats.recommended.count}x — tap to play & see your stats!`}
            </p>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/25 text-2xl">
            🎮
          </div>
        </div>
      </button>

      {/* Daily Quest Card */}
      <div className="glass-card rounded-3xl p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-500" />
            <h2 className="font-display text-base font-bold text-slate-800">Today’s Sparkle Quests</h2>
          </div>
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-extrabold text-amber-700">
            🔥 {progress.streakDays} day streak
          </span>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[
            { label: 'Phonics', cur: Math.min(3, dailyQuests.phonicsDone), max: 3, emoji: '🪄' },
            { label: 'Grammar', cur: Math.min(1, dailyQuests.grammarDone), max: 1, emoji: '🌷' },
            { label: 'Nature/Song', cur: Math.min(1, dailyQuests.natureOrSongDone), max: 1, emoji: '🌟' },
          ].map((q) => {
            const done = q.cur >= q.max;
            return (
              <div
                key={q.label}
                className={`rounded-2xl p-2.5 text-center border-2 transition-all ${
                  done
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-pink-50/70 border-pink-100 text-slate-600'
                }`}
              >
                <div className="text-lg">{done ? '✅' : q.emoji}</div>
                <div className="mt-0.5 text-[11px] font-extrabold">{q.label}</div>
                <div className="text-[11px] font-bold opacity-80">
                  {q.cur}/{q.max}
                </div>
              </div>
            );
          })}
        </div>
        {questComplete && !dailyQuests.claimed && (
          <button
            type="button"
            onClick={onClaimDaily}
            className="gold-btn mt-3 flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 font-display text-sm font-bold text-amber-950 animate-pulse-glow"
          >
            <CheckCircle2 className="h-4 w-4" /> Claim Daily Treasure (+10💎 +3⭐)!
          </button>
        )}
        {dailyQuests.claimed && (
          <p className="mt-2.5 text-center text-xs font-extrabold text-emerald-600">
            Daily treasure claimed! You are amazing! 🎉
          </p>
        )}
      </div>

      {/* 5 World Portals */}
      <div className="space-y-3">
        <h2 className="px-1 font-display text-lg font-bold text-pink-700">Choose Your Magical World</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {portals.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                playCrystalTap();
                onNavigate(p.id);
              }}
              className={`group relative overflow-hidden rounded-3xl p-4 text-left text-white shadow-lg transition-transform active:scale-[0.98] bg-gradient-to-br ${p.gradient} ${
                p.id === 'music' ? 'sm:col-span-2' : ''
              }`}
            >
              {p.image && (
                <>
                  <img
                    src={p.image}
                    alt={p.title}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35 transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className={`pointer-events-none absolute inset-0 bg-gradient-to-r ${p.gradient} opacity-75`} />
                </>
              )}
              <div className="relative flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/25 px-2.5 py-0.5 text-[11px] font-extrabold backdrop-blur-sm">
                    {p.icon} {p.badge}
                  </span>
                  <h3 className="mt-1.5 font-display text-xl font-bold drop-shadow-sm">
                    {p.title}
                  </h3>
                  <p className="mt-0.5 text-xs font-bold text-white/95 drop-shadow-sm">
                    {p.subtitle}
                  </p>
                </div>
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/25 text-3xl shadow-inner backdrop-blur-sm">
                  {p.emoji}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
