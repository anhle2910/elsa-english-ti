export type AppTab = 'home' | 'phonics' | 'spellchat' | 'games' | 'grammar' | 'nature' | 'music';

export interface UserProfile {
  childName: string;
  fullName: string;
  avatarEmoji: string;
  ttsRate: 0.72 | 0.88 | 1.0;
  showViHints: boolean;
  dailyLimitMinutes: 0 | 15 | 20 | 30;
}

export interface ProgressState {
  profile: UserProfile;
  stars: number;
  crystals: number;
  streakDays: number;
  lastActiveDate: string; // YYYY-MM-DD
  dailyPlayDate: string;
  dailyPlaySeconds: number;
  completedPhonicsWords: string[]; // lesson word ids
  completedStories: string[];
  spelledWords: string[];
  completedChats: string[];
  grammarScores: Record<string, number>; // unitId -> best score (0..total)
  unlockedNatureCards: string[];
  quizzedNatureCards: string[];
  masteredSongs: string[];
  unlockedAccessories: string[];
  equippedAccessory: string;
  gameHighScores: {
    catcher: number;
    memoryBestMoves: number;
    speedPop: number;
  };
  gamesPlayed: number;
  activityCounts: {
    speak: number;
    catcher: number;
    memory: number;
    speedPop: number;
    phonics: number;
    spellchat: number;
    grammar: number;
    nature: number;
    music: number;
  };
  dailyQuests: {
    date: string;
    phonicsDone: number;
    grammarDone: number;
    natureOrSongDone: number;
    claimed: boolean;
  };
}

export interface PhonicsWord {
  id: string;
  word: string;
  phonemes: string[];
  emoji: string;
  sentence: string;
  hint: string;
  highlightIndex?: number[];
  magicEPair?: {
    shortWord: string;
    shortPhonemes: string[];
    shortEmoji: string;
    shortSentence: string;
  };
}

export interface PhonicsWorld {
  id: string;
  title: string;
  subtitle: string;
  emoji: string;
  gradient: string;
  accent: string;
  badge: string;
  words: PhonicsWord[];
}

export interface StoryQuestion {
  question: string;
  options: string[];
  answerIndex: number;
}

export interface StoryItem {
  id: string;
  title: string;
  emoji: string;
  themeColor: string;
  lines: string[];
  questions: StoryQuestion[];
}

export type GrammarQuestionType = 'choice' | 'sentence' | 'fix';

export interface GrammarQuestion {
  id: string;
  type: GrammarQuestionType;
  prompt: string;
  emoji: string;
  sentenceTemplate?: string; // with ___
  options?: string[];
  answer?: string;
  wordsToOrder?: string[]; // for sentence train
  correctSentence?: string;
  wrongSentence?: string; // for fix-the-mistake
  explanation: string;
  viHint: string;
}

export interface GrammarUnit {
  id: string;
  unitNumber: number;
  title: string;
  shortTitle: string;
  emoji: string;
  color: string;
  ruleTitle: string;
  ruleExamples: { label: string; example: string }[];
  viSummary: string;
  questions: GrammarQuestion[];
}

export type NatureBiome = 'snow' | 'blossom' | 'garden' | 'ocean' | 'safari';

export interface NatureCard {
  id: string;
  name: string;
  syllables: string;
  biome: NatureBiome;
  emoji: string;
  category: 'Animal' | 'Plant';
  unlockCost: number;
  defaultUnlocked?: boolean;
  facts: string[];
  grammarSpotlight: {
    before: string;
    highlight: string;
    after: string;
    label: string;
  };
  quiz: {
    question: string;
    options: string[];
    answerIndex: number;
  };
}

export interface SpellWordItem {
  id: string;
  word: string;
  category: 'Nature' | 'Animals' | 'Ice Magic' | 'Music Stage';
  emoji: string;
  hint: string;
  tiles: string[]; // correct sequence of tiles (letters or digraphs)
  extraTiles: string[];
}

export interface ChatTurn {
  senderMessage: string;
  senderEmoji: string;
  audioCue: string;
  suggestedReplies: string[]; // quick bubbles
  typingTarget: string; // friendly target word/phrase for Pink Keyboard
  typingHint: string;
  friendReaction: string;
}

export interface ChatScenario {
  id: string;
  characterName: string;
  characterEmoji: string;
  avatarBg: string;
  category?: 'home' | 'school' | 'magic';
  topic: string;
  turns: ChatTurn[];
}

export interface SongLyricLine {
  id: string;
  startBeat: number;
  durationBeats: number;
  words: string[];
  rhythmTargetIndex: number; // index of word to tap in Golden Rhythm mode
  rhythmDistractors: string[]; // 2 other words
}

export interface SongTrack {
  id: string;
  title: string;
  subtitle: string;
  emoji: string;
  bpm: number;
  color: string;
  category?: 'classic' | 'original';
  grammarFocus: string;
  melodyMidi: { note: number; beat: number; dur: number }[];
  chords: { beat: number; notes: number[]; dur: number }[];
  lyrics: SongLyricLine[];
  totalBeats: number;
}
