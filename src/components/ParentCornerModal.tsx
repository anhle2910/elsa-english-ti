import { useState } from 'react';
import { Lock, RotateCcw, ShieldCheck, Sparkles, Volume2, X } from 'lucide-react';
import { ProgressState } from '../types/app';
import { getGameStats } from '../utils/gamification';
import { PHONICS_WORLDS, STORIES } from '../data/phonicsData';
import { GRAMMAR_UNITS } from '../data/grammarData';
import { NATURE_CARDS } from '../data/natureData';
import { SONGS } from '../data/songsData';
import { CHAT_SCENARIOS, SPELL_WORDS } from '../data/chatSpellData';

interface ParentCornerModalProps {
  open: boolean;
  progress: ProgressState;
  onClose: () => void;
  onUpdateProfile: (patch: Partial<ProgressState['profile']>) => void;
  onReset: () => void;
}

export function ParentCornerModal({
  open,
  progress,
  onClose,
  onUpdateProfile,
  onReset,
}: ParentCornerModalProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [answer, setAnswer] = useState('');
  const [gateError, setGateError] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [challenge] = useState(() => {
    const a = 7 + Math.floor(Math.random() * 6);
    const b = 5 + Math.floor(Math.random() * 6);
    return { a, b, sum: a + b };
  });

  if (!open) return null;

  const totalPhonicsWords = PHONICS_WORLDS.reduce((acc, w) => acc + w.words.length, 0);
  const phonicsPct = Math.round(
    ((progress.completedPhonicsWords.length + progress.completedStories.length * 4) /
      (totalPhonicsWords + STORIES.length * 4)) *
      100
  );
  const spellPct = Math.round(
    ((progress.spelledWords.length + progress.completedChats.length * 2) /
      (SPELL_WORDS.length + CHAT_SCENARIOS.length * 2)) *
      100
  );
  const grammarCompleted = GRAMMAR_UNITS.filter((u) => (progress.grammarScores[u.id] ?? 0) >= 4).length;
  const grammarPct = Math.round((grammarCompleted / GRAMMAR_UNITS.length) * 100);
  const naturePct = Math.round(
    ((progress.unlockedNatureCards.length + progress.masteredSongs.length * 2) /
      (NATURE_CARDS.length + SONGS.length * 2)) *
      100
  );

  const handleClose = () => {
    setUnlocked(false);
    setAnswer('');
    setGateError(false);
    setConfirmReset(false);
    onClose();
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (Number(answer.trim()) === challenge.sum) {
      setUnlocked(true);
      setGateError(false);
    } else {
      setGateError(true);
      setAnswer('');
    }
  };

  const playMins = Math.floor(progress.dailyPlaySeconds / 60);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-pink-950/45 p-4 backdrop-blur-sm">
      <div className="glass-card relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6 animate-pop-in">
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-pink-100 text-pink-700 hover:bg-pink-200"
          aria-label="Đóng"
        >
          <X className="h-5 w-5" />
        </button>

        {!unlocked ? (
          <div className="py-4 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-400 to-sky-400 text-white shadow-md">
              <Lock className="h-7 w-7" />
            </div>
            <h2 className="font-display text-2xl font-bold text-pink-700">Góc Phụ huynh</h2>
            <p className="mt-1 text-sm text-slate-600">
              Vui lòng giải phép tính nhỏ để mở bảng theo dõi & cài đặt cho bé:
            </p>
            <form onSubmit={handleUnlock} className="mt-5 flex flex-col items-center gap-3">
              <div className="rounded-2xl bg-pink-50 px-6 py-3 font-display text-3xl font-bold text-pink-700 border-2 border-pink-200">
                {challenge.a} + {challenge.b} = ?
              </div>
              <input
                type="number"
                inputMode="numeric"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Nhập kết quả..."
                className="w-44 rounded-2xl border-2 border-pink-300 bg-white px-4 py-2.5 text-center font-display text-xl font-bold text-slate-800 outline-none focus:border-pink-500"
                autoFocus
              />
              {gateError && (
                <p className="text-sm font-semibold text-rose-600">Chưa đúng rồi, ba/mẹ thử lại nhé!</p>
              )}
              <button
                type="submit"
                className="pink-btn mt-1 rounded-2xl px-8 py-3 font-display text-lg font-bold text-white"
              >
                Mở khóa
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-5 pt-1">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pink-100 text-pink-600">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold text-pink-700">Góc Phụ huynh</h2>
                <p className="text-xs font-semibold text-slate-500">
                  Bé {progress.profile.childName} ({progress.profile.fullName}) • Lớp 1 Tràng An, Hà Nội
                </p>
                <p className="text-[11px] font-semibold text-pink-500">
                  Hôm nay bé đã học {playMins} phút • Chuỗi {progress.streakDays} ngày 🔥
                </p>
              </div>
            </div>

            {/* 4 Pillars Progress */}
            <div className="rounded-2xl bg-pink-50/90 p-4 space-y-3 border border-pink-100">
              <h3 className="font-display text-sm font-bold text-pink-700 flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-amber-500" /> Tiến độ 4 kỹ năng
              </h3>
              {[
                { label: 'Phonics & Truyện đọc', pct: phonicsPct, color: 'bg-pink-500', detail: `${progress.completedPhonicsWords.length}/${totalPhonicsWords} từ • ${progress.completedStories.length}/${STORIES.length} truyện` },
                { label: 'Đánh vần & Chat tiếng Anh', pct: spellPct, color: 'bg-sky-500', detail: `${progress.spelledWords.length}/${SPELL_WORDS.length} từ • ${progress.completedChats.length}/${CHAT_SCENARIOS.length} chat` },
                { label: 'Ngữ pháp trực quan (8 Unit)', pct: grammarPct, color: 'bg-purple-500', detail: `${grammarCompleted}/${GRAMMAR_UNITS.length} bài đạt chuẩn` },
                { label: 'Khám phá Thiên nhiên & Ca nhạc', pct: naturePct, color: 'bg-amber-500', detail: `${progress.unlockedNatureCards.length}/${NATURE_CARDS.length} thẻ • ${progress.masteredSongs.length}/${SONGS.length} bài hát` },
              ].map((item) => (
                <div key={item.label}>
                  <div className="flex justify-between text-xs font-bold text-slate-700">
                    <span>{item.label}</span>
                    <span className="text-pink-600">{item.pct}%</span>
                  </div>
                  <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-white">
                    <div
                      className={`h-full rounded-full ${item.color} transition-all`}
                      style={{ width: `${Math.min(100, item.pct)}%` }}
                    />
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">{item.detail}</p>
                </div>
              ))}
            </div>

            {/* Play Balance Statistics (Most vs Least Played) */}
            <div className="rounded-2xl bg-sky-50/90 p-4 space-y-2.5 border border-sky-100">
              <h3 className="font-display text-sm font-bold text-sky-800">
                📊 Thống kê trò chơi & hoạt động (Chơi nhiều / Chơi ít)
              </h3>
              {(() => {
                const { items } = getGameStats(progress);
                const activityRows = [
                  ...items.map((g) => ({ label: `${g.emoji} Game: ${g.title}`, count: g.count })),
                  { label: '🪄 Phonics & Truyện', count: progress.activityCounts.phonics },
                  { label: '💬 Chat & Đánh vần', count: progress.activityCounts.spellchat },
                  { label: '🌷 Ngữ pháp', count: progress.activityCounts.grammar },
                  { label: '🦋 Khám phá Thiên nhiên', count: progress.activityCounts.nature },
                  { label: '🎤 Sân khấu Ca nhạc', count: progress.activityCounts.music },
                ].sort((a, b) => b.count - a.count);
                const maxC = Math.max(1, ...activityRows.map((r) => r.count));
                return activityRows.map((row, idx) => (
                  <div key={row.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                      <span>{row.label}</span>
                      <span className="flex items-center gap-1.5">
                        {idx === 0 && row.count > 0 && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-700">
                            🔥 Chơi nhiều nhất
                          </span>
                        )}
                        {row.count === 0 && (
                          <span className="rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-extrabold text-pink-700">
                            🌱 Chưa thử
                          </span>
                        )}
                        {row.count > 0 && idx >= activityRows.length - 2 && maxC > row.count && (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
                            🌱 Chơi ít
                          </span>
                        )}
                        <span className="text-sky-700 w-10 text-right">{row.count} lần</span>
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-white">
                      <div
                        className={`h-full rounded-full ${
                          row.count === 0 ? 'bg-pink-200' : 'bg-gradient-to-r from-sky-400 to-pink-400'
                        }`}
                        style={{ width: `${row.count === 0 ? 5 : Math.round((row.count / maxC) * 100)}%` }}
                      />
                    </div>
                  </div>
                ));
              })()}
            </div>

            {/* Child name */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">Tên ở nhà</label>
                <input
                  type="text"
                  maxLength={20}
                  value={progress.profile.childName}
                  onChange={(e) => onUpdateProfile({ childName: e.target.value || 'Tí' })}
                  className="w-full rounded-2xl border-2 border-pink-200 bg-white px-3.5 py-2 font-display text-base font-semibold text-slate-800 outline-none focus:border-pink-400"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">Tên chính thức</label>
                <input
                  type="text"
                  maxLength={30}
                  value={progress.profile.fullName}
                  onChange={(e) => onUpdateProfile({ fullName: e.target.value || 'Tú Anh' })}
                  className="w-full rounded-2xl border-2 border-sky-200 bg-white px-3.5 py-2 font-display text-base font-semibold text-slate-800 outline-none focus:border-sky-400"
                />
              </div>
            </div>

            {/* TTS Rate */}
            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-sm font-bold text-slate-700">
                <Volume2 className="h-4 w-4 text-pink-500" /> Tốc độ giọng đọc tiếng Anh
              </label>
              <div className="grid grid-cols-3 gap-2">
                {([
                  { val: 0.72, label: 'Chậm rõ' },
                  { val: 0.88, label: 'Vừa (Khuyên)' },
                  { val: 1.0, label: 'Tự nhiên' },
                ] as const).map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => onUpdateProfile({ ttsRate: opt.val })}
                    className={`rounded-xl py-2 text-xs font-bold border-2 transition-all ${
                      progress.profile.ttsRate === opt.val
                        ? 'border-pink-500 bg-pink-500 text-white shadow-sm'
                        : 'border-pink-200 bg-white text-slate-600'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Vietnamese Hints Toggle */}
            <div className="flex items-center justify-between rounded-2xl bg-sky-50 px-4 py-3 border border-sky-100">
              <div>
                <p className="text-sm font-bold text-slate-700">Gợi ý tiếng Việt ở mục Ngữ pháp</p>
                <p className="text-xs text-slate-500">Hỗ trợ ba/mẹ hoặc bé đọc hiểu nhanh hơn</p>
              </div>
              <button
                type="button"
                onClick={() => onUpdateProfile({ showViHints: !progress.profile.showViHints })}
                className={`h-8 w-14 rounded-full p-1 transition-colors ${
                  progress.profile.showViHints ? 'bg-pink-500' : 'bg-slate-300'
                }`}
              >
                <div
                  className={`h-6 w-6 rounded-full bg-white shadow transition-transform ${
                    progress.profile.showViHints ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Daily Limit */}
            <div className="space-y-2">
              <label className="block text-sm font-bold text-slate-700">Nhắc nghỉ mắt mỗi ngày</label>
              <div className="grid grid-cols-4 gap-2">
                {([
                  { val: 15, label: '15p' },
                  { val: 20, label: '20p' },
                  { val: 30, label: '30p' },
                  { val: 0, label: 'Tắt' },
                ] as const).map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => onUpdateProfile({ dailyLimitMinutes: opt.val })}
                    className={`rounded-xl py-2 text-xs font-bold border-2 transition-all ${
                      progress.profile.dailyLimitMinutes === opt.val
                        ? 'border-sky-500 bg-sky-500 text-white'
                        : 'border-sky-100 bg-white text-slate-600'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Reset */}
            <div className="border-t border-pink-100 pt-3">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-rose-200 bg-rose-50 py-2.5 text-sm font-bold text-rose-600"
                >
                  <RotateCcw className="h-4 w-4" /> Đặt lại tiến độ học
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onReset();
                      handleClose();
                    }}
                    className="flex-1 rounded-2xl bg-rose-500 py-2.5 text-sm font-bold text-white"
                  >
                    Xác nhận xóa
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="flex-1 rounded-2xl bg-slate-200 py-2.5 text-sm font-bold text-slate-700"
                  >
                    Hủy
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
