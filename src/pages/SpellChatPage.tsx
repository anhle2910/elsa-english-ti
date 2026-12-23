import { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Delete, Keyboard, MessageCircleHeart, Send, Sparkles, Volume2 } from 'lucide-react';
import confetti from 'canvas-confetti';
import { CHAT_SCENARIOS, SPELL_WORDS } from '../data/chatSpellData';
import { ChatScenario, ProgressState } from '../types/app';
import { speakText, speakWord } from '../utils/speech';
import { playCrystalTap, playGentleTryAgain, playSparkle, playSuccessChime } from '../utils/sound';
import { InteractiveWordText } from '../components/InteractiveWordText';

interface SpellChatPageProps {
  progress: ProgressState;
  onWordSpelled: (wordId: string) => void;
  onChatCompleted: (chatId: string) => void;
}

const KEY_ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
];

export function SpellChatPage({ progress, onWordSpelled, onChatCompleted }: SpellChatPageProps) {
  const [mode, setMode] = useState<'chat' | 'spell'>('chat');

  // --- Speller State ---
  const [spellCategory, setSpellCategory] = useState<'All' | 'Nature' | 'Animals' | 'Ice Magic' | 'Music Stage'>('All');
  const filteredWords = useMemo(
    () => (spellCategory === 'All' ? SPELL_WORDS : SPELL_WORDS.filter((w) => w.category === spellCategory)),
    [spellCategory]
  );
  const [spellIdx, setSpellIdx] = useState(0);
  const activeSpell = filteredWords[spellIdx % filteredWords.length];
  const [pickedTiles, setPickedTiles] = useState<string[]>([]);
  const [spellFeedback, setSpellFeedback] = useState<'idle' | 'ok' | 'try'>('idle');

  const shuffledTiles = useMemo(() => {
    const pool = [...activeSpell.tiles, ...activeSpell.extraTiles].map((t, i) => ({ t, id: `${activeSpell.id}-${i}-${t}` }));
    return pool.sort((a, b) => a.t.localeCompare(b.t) + (a.id.charCodeAt(a.id.length - 1) % 3) - 1);
  }, [activeSpell]);

  const [usedTileIds, setUsedTileIds] = useState<string[]>([]);

  const resetSpellRound = (nextIdx: number) => {
    setSpellIdx(nextIdx);
    setPickedTiles([]);
    setUsedTileIds([]);
    setSpellFeedback('idle');
  };

  const handleTileTap = (tile: string, tileId: string) => {
    if (spellFeedback === 'ok') return;
    playCrystalTap();
    speakWord(tile, false);
    const nextPicked = [...pickedTiles, tile];
    setPickedTiles(nextPicked);
    setUsedTileIds([...usedTileIds, tileId]);

    if (nextPicked.length === activeSpell.tiles.length) {
      if (nextPicked.join('') === activeSpell.tiles.join('')) {
        playSuccessChime();
        confetti({ particleCount: 45, spread: 60, origin: { y: 0.68 } });
        setSpellFeedback('ok');
        speakWord(activeSpell.word, false);
        onWordSpelled(activeSpell.id);
      } else {
        playGentleTryAgain();
        setSpellFeedback('try');
        window.setTimeout(() => {
          setPickedTiles([]);
          setUsedTileIds([]);
          setSpellFeedback('idle');
        }, 700);
      }
    }
  };

  // --- Princess Messenger Chat State ---
  const [chatFilter, setChatFilter] = useState<'all' | 'home' | 'school' | 'magic'>('all');
  const [activeChat, setActiveChat] = useState<ChatScenario | null>(null);
  const [turnIdx, setTurnIdx] = useState(0);
  const [messages, setMessages] = useState<{ from: 'friend' | 'me'; text: string; emoji?: string }[]>([]);
  const [showKeyboard, setShowKeyboard] = useState(false);
  const [typedText, setTypedText] = useState('');
  const [chatDone, setChatDone] = useState(false);

  const openChat = (scenario: ChatScenario) => {
    playCrystalTap();
    setActiveChat(scenario);
    setTurnIdx(0);
    setChatDone(false);
    setTypedText('');
    setShowKeyboard(false);
    const first = scenario.turns[0];
    setMessages([{ from: 'friend', text: first.senderMessage, emoji: first.senderEmoji }]);
    speakText(first.audioCue);
  };

  const sendReply = (replyText: string) => {
    if (!activeChat || chatDone) return;
    playSparkle();
    const turn = activeChat.turns[turnIdx];
    const nextMsgs: { from: 'friend' | 'me'; text: string; emoji?: string }[] = [
      ...messages,
      { from: 'me', text: replyText },
      { from: 'friend', text: turn.friendReaction, emoji: '✨' },
    ];
    speakText(turn.friendReaction);
    setTypedText('');
    setShowKeyboard(false);

    if (turnIdx + 1 < activeChat.turns.length) {
      const nextTurn = activeChat.turns[turnIdx + 1];
      nextMsgs.push({ from: 'friend', text: nextTurn.senderMessage, emoji: nextTurn.senderEmoji });
      setMessages(nextMsgs);
      setTurnIdx(turnIdx + 1);
      window.setTimeout(() => speakText(nextTurn.audioCue), 1400);
    } else {
      setMessages(nextMsgs);
      setChatDone(true);
      playSuccessChime();
      confetti({ particleCount: 60, spread: 70, origin: { y: 0.7 } });
      onChatCompleted(activeChat.id);
    }
  };

  const handleKeyboardSend = () => {
    if (!activeChat) return;
    const clean = typedText.trim().toLowerCase();
    if (!clean) return;
    sendReply(typedText.trim());
  };

  // --- Active Messenger Chat Thread ---
  if (mode === 'chat' && activeChat) {
    const currentTurn = activeChat.turns[turnIdx];
    return (
      <div className="space-y-3 pb-6 animate-pop-in">
        {/* Chat Header */}
        <div className="glass-card flex items-center gap-3 rounded-3xl px-4 py-3">
          <button
            type="button"
            onClick={() => {
              playCrystalTap();
              setActiveChat(null);
            }}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-pink-100 text-pink-600"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className={`flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br ${activeChat.avatarBg} text-2xl shadow-sm`}>
            {activeChat.characterEmoji}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-base font-bold text-slate-800 truncate">{activeChat.characterName}</h3>
            <p className="text-[11px] font-bold text-emerald-500">● Online in Pink Ice Kingdom</p>
          </div>
        </div>

        {/* Messages Thread */}
        <div className="glass-card rounded-3xl p-4 space-y-3 min-h-[260px] max-h-[380px] overflow-y-auto">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.from === 'me' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-3xl px-4 py-2.5 shadow-sm ${
                  m.from === 'me'
                    ? 'bg-gradient-to-br from-pink-500 to-fuchsia-500 text-white font-bold rounded-br-md'
                    : 'bg-white border-2 border-pink-100 text-slate-800 rounded-bl-md'
                }`}
              >
                {m.from === 'friend' ? (
                  <div className="flex items-start gap-2">
                    <button
                      type="button"
                      onClick={() => speakText(m.text)}
                      className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-pink-100 text-pink-600"
                      aria-label="Play message"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                    <InteractiveWordText text={m.text} className="text-sm font-bold text-slate-800" />
                  </div>
                ) : (
                  <span className="text-sm">{m.text}</span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Reply Bar */}
        {!chatDone ? (
          <div className="glass-card rounded-3xl p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold text-pink-600 uppercase">
                {showKeyboard ? `Type English: "${currentTurn.typingTarget}" (${currentTurn.typingHint})` : 'Tap a reply or type!'}
              </span>
              <button
                type="button"
                onClick={() => {
                  playCrystalTap();
                  setShowKeyboard(!showKeyboard);
                }}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold transition-all ${
                  showKeyboard ? 'bg-pink-500 text-white' : 'bg-sky-100 text-sky-700'
                }`}
              >
                <Keyboard className="h-3.5 w-3.5" /> {showKeyboard ? 'Quick Bubbles' : 'Pink Keyboard'}
              </button>
            </div>

            {!showKeyboard ? (
              <div className="flex flex-wrap gap-2">
                {currentTurn.suggestedReplies.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => sendReply(r)}
                    className="rounded-2xl border-2 border-pink-200 bg-white px-3.5 py-2 text-sm font-extrabold text-pink-700 shadow-sm hover:bg-pink-50 active:scale-95"
                  >
                    {r}
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="flex-1 rounded-2xl border-2 border-pink-300 bg-white px-4 py-2.5 font-display text-lg font-bold text-slate-800 min-h-[46px]">
                    {typedText || <span className="text-pink-300">Type here...</span>}
                  </div>
                  <button
                    type="button"
                    onClick={handleKeyboardSend}
                    className="pink-btn flex h-11 w-11 items-center justify-center rounded-2xl text-white"
                    aria-label="Send message"
                  >
                    <Send className="h-5 w-5" />
                  </button>
                </div>
                {/* Pink Crystal Keyboard */}
                <div className="space-y-1.5 select-none">
                  {KEY_ROWS.map((row, ri) => (
                    <div key={ri} className="flex justify-center gap-1">
                      {row.map((key) => {
                        const isHintKey = currentTurn.typingTarget.toLowerCase().includes(key);
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => {
                              playCrystalTap();
                              setTypedText((prev) => prev + key);
                            }}
                            className={`h-10 min-w-[30px] flex-1 max-w-[38px] rounded-xl font-display text-base font-bold shadow-sm active:scale-95 border ${
                              isHintKey
                                ? 'bg-amber-100 border-amber-300 text-pink-800'
                                : 'bg-white border-pink-200 text-slate-700'
                            }`}
                          >
                            {key}
                          </button>
                        );
                      })}
                      {ri === 2 && (
                        <button
                          type="button"
                          onClick={() => {
                            playCrystalTap();
                            setTypedText((prev) => prev.slice(0, -1));
                          }}
                          className="flex h-10 w-11 items-center justify-center rounded-xl bg-rose-100 border border-rose-300 text-rose-600 active:scale-95"
                          aria-label="Backspace"
                        >
                          <Delete className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => {
                        playCrystalTap();
                        setTypedText((prev) => prev + ' ');
                      }}
                      className="h-9 w-44 rounded-xl bg-white border border-pink-200 text-xs font-extrabold text-pink-500 active:scale-95"
                    >
                      space
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="glass-card rounded-3xl p-4 text-center space-y-2">
            <p className="font-display text-lg font-bold text-emerald-600">
              Chat complete! You earned +2⭐ +6💎! 🎉
            </p>
            <button
              type="button"
              onClick={() => setActiveChat(null)}
              className="pink-btn rounded-2xl px-6 py-2.5 font-display text-sm font-bold text-white"
            >
              Chat With Another Friend
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-6 animate-pop-in">
      {/* Mode Switcher */}
      <div className="glass-card rounded-3xl p-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            playCrystalTap();
            setMode('chat');
          }}
          className={`flex items-center justify-center gap-2 rounded-2xl py-2.5 font-display text-sm font-bold transition-all ${
            mode === 'chat'
              ? 'bg-gradient-to-r from-pink-500 to-fuchsia-500 text-white shadow-md'
              : 'text-slate-600 hover:bg-pink-50'
          }`}
        >
          <MessageCircleHeart className="h-4 w-4" /> Princess Chat
        </button>
        <button
          type="button"
          onClick={() => {
            playCrystalTap();
            setMode('spell');
          }}
          className={`flex items-center justify-center gap-2 rounded-2xl py-2.5 font-display text-sm font-bold transition-all ${
            mode === 'spell'
              ? 'bg-gradient-to-r from-sky-500 to-pink-500 text-white shadow-md'
              : 'text-slate-600 hover:bg-pink-50'
          }`}
        >
          <Sparkles className="h-4 w-4" /> Crystal Speller
        </button>
      </div>

      {mode === 'chat' ? (
        <div className="space-y-3">
          <div className="glass-card rounded-3xl p-4">
            <h2 className="font-display text-xl font-bold text-pink-700">Princess Messenger</h2>
            <p className="text-xs font-semibold text-slate-600">
              Practice daily English at Home, School & Magic Kingdom!
            </p>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {([
              { id: 'all', label: `All (${CHAT_SCENARIOS.length})`, emoji: '💬' },
              { id: 'home', label: `At Home (${CHAT_SCENARIOS.filter((c) => c.category === 'home').length})`, emoji: '🏠' },
              { id: 'school', label: `At School (${CHAT_SCENARIOS.filter((c) => c.category === 'school').length})`, emoji: '🏫' },
              { id: 'magic', label: `Magic (${CHAT_SCENARIOS.filter((c) => (c.category ?? 'magic') === 'magic').length})`, emoji: '❄️' },
            ] as const).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  playCrystalTap();
                  setChatFilter(f.id);
                }}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-extrabold border-2 transition-all ${
                  chatFilter === f.id
                    ? 'bg-pink-500 border-pink-500 text-white shadow-sm'
                    : 'bg-white border-pink-200 text-slate-600'
                }`}
              >
                {f.emoji} {f.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {CHAT_SCENARIOS.filter((c) => chatFilter === 'all' || (c.category ?? 'magic') === chatFilter).map((chat) => {
              const done = progress.completedChats.includes(chat.id);
              return (
                <button
                  key={chat.id}
                  type="button"
                  onClick={() => openChat(chat)}
                  className="glass-card flex items-center gap-3 rounded-3xl p-3.5 text-left transition-transform active:scale-[0.98]"
                >
                  <div className={`relative flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${chat.avatarBg} text-3xl shadow-sm`}>
                    {chat.characterEmoji}
                    <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full bg-emerald-400 ring-2 ring-white" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-base font-bold text-slate-800 truncate">{chat.characterName}</h3>
                    <p className="text-xs font-semibold text-pink-600 truncate">{chat.topic}</p>
                  </div>
                  {done && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Category Filters */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {(['All', 'Nature', 'Animals', 'Ice Magic', 'Music Stage'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  playCrystalTap();
                  setSpellCategory(cat);
                  resetSpellRound(0);
                }}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-extrabold border-2 transition-all ${
                  spellCategory === cat
                    ? 'bg-pink-500 border-pink-500 text-white'
                    : 'bg-white border-pink-200 text-slate-600'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="glass-card rounded-3xl p-5 text-center space-y-4">
            <div className="flex items-center justify-between text-xs font-extrabold text-pink-600">
              <span>{activeSpell.category}</span>
              <span>
                {progress.spelledWords.includes(activeSpell.id) ? '✅ Spelled! • ' : ''}
                {(spellIdx % filteredWords.length) + 1}/{filteredWords.length}
              </span>
            </div>

            <div className="text-7xl animate-float">{activeSpell.emoji}</div>
            <p className="text-sm font-bold text-slate-600">💡 {activeSpell.hint}</p>

            <button
              type="button"
              onClick={() => {
                playCrystalTap();
                speakWord(activeSpell.word, true);
              }}
              className="ice-btn inline-flex items-center gap-1.5 rounded-2xl px-5 py-2.5 font-display text-sm font-bold text-white"
            >
              <Volume2 className="h-4 w-4" /> Hear Word
            </button>

            {/* Target Slots */}
            <div className="flex flex-wrap justify-center gap-2">
              {activeSpell.tiles.map((_, idx) => {
                const filled = pickedTiles[idx];
                return (
                  <div
                    key={idx}
                    className={`flex h-16 min-w-[60px] items-center justify-center rounded-2xl border-2 px-3 font-display text-2xl font-bold transition-all ${
                      spellFeedback === 'ok'
                        ? 'bg-emerald-100 border-emerald-400 text-emerald-700 scale-105'
                        : spellFeedback === 'try'
                        ? 'bg-rose-100 border-rose-400 text-rose-600'
                        : filled
                        ? 'bg-pink-100 border-pink-400 text-pink-800'
                        : 'bg-white/70 border-dashed border-pink-300 text-pink-300'
                    }`}
                  >
                    {filled ?? '?'}
                  </div>
                );
              })}
            </div>

            {/* Letter / Digraph Tile Bank */}
            <div className="flex flex-wrap justify-center gap-2.5 pt-1">
              {shuffledTiles.map((item) => {
                const used = usedTileIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={used}
                    onClick={() => handleTileTap(item.t, item.id)}
                    className={`min-w-[58px] rounded-2xl border-2 px-4 py-3 font-display text-2xl font-bold shadow-md transition-all active:scale-95 ${
                      used
                        ? 'bg-slate-100 border-slate-200 text-slate-300 cursor-default shadow-none'
                        : 'bg-gradient-to-b from-white to-pink-50 border-pink-300 text-slate-800 hover:border-pink-500'
                    }`}
                  >
                    {item.t}
                  </button>
                );
              })}
            </div>

            {spellFeedback === 'ok' ? (
              <button
                type="button"
                onClick={() => {
                  playCrystalTap();
                  resetSpellRound((spellIdx + 1) % filteredWords.length);
                }}
                className="gold-btn w-full rounded-2xl py-3 font-display text-base font-bold text-amber-950"
              >
                Awesome! Next Word →
              </button>
            ) : (
              <div className="flex justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setPickedTiles([]);
                    setUsedTileIds([]);
                  }}
                  className="text-xs font-extrabold text-pink-500 underline"
                >
                  Clear tiles
                </button>
                <button
                  type="button"
                  onClick={() => resetSpellRound((spellIdx + 1) % filteredWords.length)}
                  className="text-xs font-extrabold text-slate-400 underline"
                >
                  Skip word
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
