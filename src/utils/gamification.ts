import { ProgressState } from '../types/app';

export interface LevelInfo {
  level: number;
  title: string;
  emoji: string;
  xp: number;
  nextLevelXp: number;
  progressPct: number;
}

const LEVELS = [
  { level: 1, title: 'Snowflake Spark', emoji: '❄️', minXp: 0 },
  { level: 2, title: 'Pink Crystal Reader', emoji: '💎', minXp: 60 },
  { level: 3, title: 'Blossom Explorer', emoji: '🌸', minXp: 150 },
  { level: 4, title: 'Golden Star Singer', emoji: '🌟', minXp: 280 },
  { level: 5, title: 'Ice Palace Scholar', emoji: '👸', minXp: 450 },
  { level: 6, title: 'Diamond Queen', emoji: '👑', minXp: 700 },
];

export function computeLevelInfo(progress: ProgressState): LevelInfo {
  const xp =
    progress.stars * 8 +
    progress.completedPhonicsWords.length * 4 +
    progress.completedStories.length * 15 +
    progress.spelledWords.length * 5 +
    progress.completedChats.length * 12 +
    progress.gamesPlayed * 12;

  let current = LEVELS[0];
  let next = LEVELS[1];
  for (let i = 0; i < LEVELS.length; i++) {
    if (xp >= LEVELS[i].minXp) {
      current = LEVELS[i];
      next = LEVELS[i + 1] ?? { ...LEVELS[i], minXp: LEVELS[i].minXp + 250 };
    }
  }

  const span = Math.max(1, next.minXp - current.minXp);
  const progressPct = Math.min(100, Math.round(((xp - current.minXp) / span) * 100));

  return {
    level: current.level,
    title: current.title,
    emoji: current.emoji,
    xp,
    nextLevelXp: next.minXp,
    progressPct,
  };
}

export interface CrystalAccessory {
  id: string;
  name: string;
  emoji: string;
  cost: number;
  desc: string;
}

export const CRYSTAL_ACCESSORIES: CrystalAccessory[] = [
  { id: 'crystal-tiara', name: 'Ice Tiara', emoji: '👑', cost: 0, desc: 'Sparkling starter crown' },
  { id: 'snow-fox-pet', name: 'Snow Fox', emoji: '🦊', cost: 15, desc: 'Fluffy ice palace buddy' },
  { id: 'pink-unicorn', name: 'Pink Unicorn', emoji: '🦄', cost: 25, desc: 'Magical rainbow friend' },
  { id: 'aurora-wings', name: 'Fairy Wings', emoji: '🦋', cost: 30, desc: 'Glowing pink & ice wings' },
  { id: 'golden-mic', name: 'Golden Mic', emoji: '🎤', cost: 35, desc: 'Pop star concert mic' },
  { id: 'diamond-castle', name: 'Ice Castle', emoji: '🏰', cost: 50, desc: 'Grand crystal palace' },
];

export interface TrophyBadge {
  id: string;
  title: string;
  emoji: string;
  desc: string;
  unlocked: boolean;
}

export function getTrophyBadges(progress: ProgressState): TrophyBadge[] {
  const grammarPassed = Object.values(progress.grammarScores).filter((s) => s >= 4).length;
  return [
    {
      id: 'b-reader',
      title: 'Word Blender',
      emoji: '🪄',
      desc: 'Master 5 phonics words',
      unlocked: progress.completedPhonicsWords.length >= 5,
    },
    {
      id: 'b-story',
      title: 'Story Explorer',
      emoji: '📖',
      desc: 'Finish 1 mini-story',
      unlocked: progress.completedStories.length >= 1,
    },
    {
      id: 'b-chat',
      title: 'Chat Superstar',
      emoji: '💬',
      desc: 'Complete 2 English chats',
      unlocked: progress.completedChats.length >= 2,
    },
    {
      id: 'b-grammar',
      title: 'Grammar Fairy',
      emoji: '🌷',
      desc: 'Master 2 grammar units',
      unlocked: grammarPassed >= 2,
    },
    {
      id: 'b-nature',
      title: 'Animal Keeper',
      emoji: '🦁',
      desc: 'Unlock 12 nature cards',
      unlocked: progress.unlockedNatureCards.length >= 12,
    },
    {
      id: 'b-singer',
      title: 'Golden Singer',
      emoji: '🎤',
      desc: 'Sing 2 songs on stage',
      unlocked: progress.masteredSongs.length >= 2,
    },
    {
      id: 'b-gamer',
      title: 'Arcade Champ',
      emoji: '🎮',
      desc: 'Finish 3 mini-games',
      unlocked: progress.gamesPlayed >= 3,
    },
    {
      id: 'b-streak',
      title: 'Daily Sparkle',
      emoji: '🔥',
      desc: '3-day learning streak',
      unlocked: progress.streakDays >= 3,
    },
  ];
}

export type GameKey = 'speak' | 'catcher' | 'memory' | 'speedPop';

export interface GameStatSummary {
  key: GameKey;
  title: string;
  emoji: string;
  count: number;
  isNew: boolean;
  statusLabel: string;
  statusKind: 'favorite' | 'new' | 'tryMore' | 'balanced';
}

export function getGameStats(progress: ProgressState): {
  items: GameStatSummary[];
  recommended: GameStatSummary;
  unplayedCount: number;
} {
  const c = progress.activityCounts;
  const raw: { key: GameKey; title: string; emoji: string; count: number }[] = [
    { key: 'speak', title: 'Speak & Shine!', emoji: '🎤', count: c.speak },
    { key: 'catcher', title: 'Snowflake Catcher', emoji: '❄️', count: c.catcher },
    { key: 'memory', title: 'Crystal Memory', emoji: '🃏', count: c.memory },
    { key: 'speedPop', title: 'Speed Quiz Pop!', emoji: '⚡', count: c.speedPop },
  ];

  const maxCount = Math.max(...raw.map((r) => r.count));
  const minCount = Math.min(...raw.map((r) => r.count));

  const items: GameStatSummary[] = raw.map((r) => {
    const isNew = r.count === 0;
    let statusKind: GameStatSummary['statusKind'] = 'balanced';
    let statusLabel = '✨ Playing!';
    if (isNew) {
      statusKind = 'new';
      statusLabel = '🆕 New! +2⭐ Bonus';
    } else if (maxCount > 0 && r.count === maxCount && maxCount > minCount) {
      statusKind = 'favorite';
      statusLabel = '🔥 Favorite!';
    } else if (r.count === minCount && maxCount > minCount) {
      statusKind = 'tryMore';
      statusLabel = '🌱 Play more!';
    }
    return { ...r, isNew, statusKind, statusLabel };
  });

  // Recommend first unplayed game, otherwise the least-played game
  const sortedByLeast = [...items].sort((a, b) => a.count - b.count);
  return {
    items,
    recommended: sortedByLeast[0],
    unplayedCount: items.filter((i) => i.isNew).length,
  };
}
