import { ProgressState } from '../types/app';

const STORAGE_KEY = 'crystal_rose_english_progress_v1';

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createInitialProgress(): ProgressState {
  const today = getTodayKey();
  return {
    profile: {
      childName: 'Tí',
      fullName: 'Tú Anh',
      avatarEmoji: '👸',
      ttsRate: 0.88,
      showViHints: true,
      dailyLimitMinutes: 20,
    },
    stars: 5,
    crystals: 20,
    streakDays: 1,
    lastActiveDate: today,
    dailyPlayDate: today,
    dailyPlaySeconds: 0,
    completedPhonicsWords: [],
    completedStories: [],
    spelledWords: [],
    completedChats: [],
    grammarScores: {},
    unlockedNatureCards: [
      'arctic-fox',
      'snowy-owl',
      'cherry-blossom',
      'monarch-butterfly',
      'sunflower',
      'dolphin',
      'cow',
      'lion',
      'elephant',
      'giant-panda',
    ],
    quizzedNatureCards: [],
    masteredSongs: [],
    unlockedAccessories: ['crystal-tiara'],
    equippedAccessory: 'crystal-tiara',
    gameHighScores: {
      catcher: 0,
      memoryBestMoves: 0,
      speedPop: 0,
    },
    gamesPlayed: 0,
    activityCounts: {
      speak: 0,
      catcher: 0,
      memory: 0,
      speedPop: 0,
      phonics: 0,
      spellchat: 0,
      grammar: 0,
      nature: 0,
      music: 0,
    },
    dailyQuests: {
      date: today,
      phonicsDone: 0,
      grammarDone: 0,
      natureOrSongDone: 0,
      claimed: false,
    },
  };
}

export function loadProgress(): ProgressState {
  const fallback = createInitialProgress();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    const today = getTodayKey();

    let streakDays = parsed.streakDays ?? 1;
    const lastDate = parsed.lastActiveDate ?? today;
    if (lastDate !== today) {
      const prev = new Date(lastDate + 'T00:00:00');
      const curr = new Date(today + 'T00:00:00');
      const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays === 1) {
        streakDays += 1;
      } else if (diffDays > 1) {
        streakDays = 1;
      }
    }

    const dailyPlaySeconds = parsed.dailyPlayDate === today ? (parsed.dailyPlaySeconds ?? 0) : 0;
    const dailyQuests =
      parsed.dailyQuests && parsed.dailyQuests.date === today
        ? parsed.dailyQuests
        : {
            date: today,
            phonicsDone: 0,
            grammarDone: 0,
            natureOrSongDone: 0,
            claimed: false,
          };

    const mergedProfile = {
      ...fallback.profile,
      ...(parsed.profile ?? {}),
    };
    if (!mergedProfile.childName || mergedProfile.childName === 'Little Star') {
      mergedProfile.childName = 'Tí';
    }
    if (!mergedProfile.fullName) {
      mergedProfile.fullName = 'Tú Anh';
    }

    return {
      ...fallback,
      ...parsed,
      profile: mergedProfile,
      streakDays,
      lastActiveDate: today,
      dailyPlayDate: today,
      dailyPlaySeconds,
      dailyQuests,
      unlockedNatureCards: Array.isArray(parsed.unlockedNatureCards)
        ? Array.from(new Set([...fallback.unlockedNatureCards, ...parsed.unlockedNatureCards]))
        : fallback.unlockedNatureCards,
      unlockedAccessories: Array.isArray(parsed.unlockedAccessories)
        ? Array.from(new Set([...fallback.unlockedAccessories, ...parsed.unlockedAccessories]))
        : fallback.unlockedAccessories,
      equippedAccessory: parsed.equippedAccessory ?? fallback.equippedAccessory,
      gameHighScores: {
        ...fallback.gameHighScores,
        ...(parsed.gameHighScores ?? {}),
      },
      gamesPlayed: parsed.gamesPlayed ?? 0,
      activityCounts: {
        ...fallback.activityCounts,
        ...(parsed.activityCounts ?? {}),
      },
    };
  } catch {
    return fallback;
  }
}

export function saveProgress(state: ProgressState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function resetProgress(): ProgressState {
  const fresh = createInitialProgress();
  saveProgress(fresh);
  return fresh;
}
