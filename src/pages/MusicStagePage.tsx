import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Music, Play, Sparkles, Square, Star, Volume2 } from 'lucide-react';
import confetti from 'canvas-confetti';
import { SONGS } from '../data/songsData';
import { ProgressState, SongTrack } from '../types/app';
import { MusicStagePlayer, playCrystalTap, playGentleTryAgain, playSuccessChime } from '../utils/sound';
import { speakText, stopSpeech } from '../utils/speech';

interface MusicStagePageProps {
  progress: ProgressState;
  onSongMastered: (songId: string) => void;
}

export function MusicStagePage({ progress, onSongMastered }: MusicStagePageProps) {
  const [selectedSong, setSelectedSong] = useState<SongTrack>(SONGS[0]);
  const [songFilter, setSongFilter] = useState<'all' | 'classic' | 'original'>('all');
  const [stageMode, setStageMode] = useState<'karaoke' | 'rhythm'>('karaoke');
  const [slowMode, setSlowMode] = useState(false);
  const [vocalGuide, setVocalGuide] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [tappedLines, setTappedLines] = useState<Record<string, boolean>>({});
  const [finished, setFinished] = useState(false);

  const playerRef = useRef<MusicStagePlayer | null>(null);

  useEffect(() => {
    playerRef.current = new MusicStagePlayer((beat, isDone) => {
      setCurrentBeat(beat);
      if (isDone) {
        setPlaying(false);
        setFinished(true);
        playSuccessChime();
        confetti({ particleCount: 75, spread: 80, origin: { y: 0.65 } });
        onSongMastered(selectedSong.id);
      }
    });
    return () => {
      playerRef.current?.stop();
    };
  }, [selectedSong, onSongMastered]);

  const stopSong = () => {
    playerRef.current?.stop();
    stopSpeech();
    setPlaying(false);
  };

  const handleTogglePlay = () => {
    if (playing) {
      stopSong();
      return;
    }
    setFinished(false);
    setTappedLines({});
    setScore(0);
    setCombo(0);
    setCurrentBeat(0);
    setPlaying(true);
    playerRef.current?.start(selectedSong, slowMode ? 0.78 : 1.0);
  };

  const handlePickSong = (song: SongTrack) => {
    stopSong();
    playCrystalTap();
    setSelectedSong(song);
    setCurrentBeat(0);
    setFinished(false);
    setTappedLines({});
    setScore(0);
    setCombo(0);
  };

  const activeLine = useMemo(() => {
    return (
      selectedSong.lyrics.find(
        (l) => currentBeat >= l.startBeat && currentBeat < l.startBeat + l.durationBeats
      ) ?? selectedSong.lyrics[0]
    );
  }, [selectedSong, currentBeat]);

  const lastSpokenLineRef = useRef<string | null>(null);

  useEffect(() => {
    if (!playing) {
      lastSpokenLineRef.current = null;
      return;
    }
    if (vocalGuide && activeLine && lastSpokenLineRef.current !== activeLine.id) {
      lastSpokenLineRef.current = activeLine.id;
      const rate = Math.min(1.15, (selectedSong.bpm / 100) * (slowMode ? 0.82 : 1.0));
      speakText(activeLine.words.join(' '), rate);
    }
  }, [playing, vocalGuide, activeLine, selectedSong.bpm, slowMode]);

  const lineProgress = Math.max(
    0,
    Math.min(1, (currentBeat - activeLine.startBeat) / activeLine.durationBeats)
  );
  const activeWordIdx = playing
    ? Math.min(activeLine.words.length - 1, Math.floor(lineProgress * activeLine.words.length))
    : -1;

  const rhythmOptions = useMemo(() => {
    const target = activeLine.words[activeLine.rhythmTargetIndex];
    return [target, ...activeLine.rhythmDistractors].sort();
  }, [activeLine]);

  const handleRhythmTap = (word: string) => {
    if (tappedLines[activeLine.id]) return;
    const target = activeLine.words[activeLine.rhythmTargetIndex];
    if (word === target) {
      playSuccessChime();
      setScore((s) => s + 10);
      setCombo((c) => c + 1);
      setTappedLines((prev) => ({ ...prev, [activeLine.id]: true }));
    } else {
      playGentleTryAgain();
      setCombo(0);
    }
  };

  const pct = Math.min(100, (currentBeat / selectedSong.totalBeats) * 100);

  return (
    <div className="space-y-4 pb-6 animate-pop-in">
      {/* Golden Stage Banner */}
      <div className="relative overflow-hidden rounded-3xl shadow-xl">
        <img src="./images/golden-stage.jpg" alt="Golden Star Stage" className="h-44 w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-pink-950/85 via-fuchsia-900/35 to-transparent p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-300/95 px-3 py-1 text-[11px] font-extrabold text-amber-950 shadow">
              <Star className="h-3.5 w-3.5 fill-amber-700" /> Golden Star Stage
            </span>
            {playing && (
              <div className="flex items-end gap-1 h-5">
                {[0, 0.2, 0.4, 0.1, 0.3].map((d, i) => (
                  <span
                    key={i}
                    className="w-1.5 h-full rounded-full bg-amber-300 origin-bottom"
                    style={{ animation: `bounceEqualizer 0.6s ease-in-out ${d}s infinite` }}
                  />
                ))}
              </div>
            )}
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold text-white drop-shadow">
              {selectedSong.emoji} {selectedSong.title}
            </h2>
            <p className="text-xs font-bold text-amber-100">{selectedSong.grammarFocus}</p>
          </div>
        </div>
      </div>

      {/* Mode & Tempo Controls */}
      <div className="glass-card rounded-3xl p-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setStageMode('karaoke')}
          className={`flex-1 rounded-2xl py-2 font-display text-xs font-bold transition-all ${
            stageMode === 'karaoke' ? 'bg-pink-500 text-white shadow' : 'text-slate-600'
          }`}
        >
          🎤 Karaoke Sing
        </button>
        <button
          type="button"
          onClick={() => setStageMode('rhythm')}
          className={`flex-1 rounded-2xl py-2 font-display text-xs font-bold transition-all ${
            stageMode === 'rhythm' ? 'bg-amber-400 text-amber-950 shadow' : 'text-slate-600'
          }`}
        >
          ⭐ Rhythm Tap
        </button>
        <button
          type="button"
          onClick={() => {
            stopSong();
            setSlowMode(!slowMode);
          }}
          className={`rounded-2xl px-3 py-2 text-xs font-extrabold border-2 ${
            slowMode ? 'bg-sky-100 border-sky-400 text-sky-700' : 'bg-white border-pink-200 text-slate-500'
          }`}
        >
          {slowMode ? 'Slow 0.8x' : 'Normal'}
        </button>
        <button
          type="button"
          onClick={() => setVocalGuide((v) => !v)}
          className={`rounded-2xl px-3 py-2 text-xs font-extrabold border-2 ${
            vocalGuide ? 'bg-emerald-100 border-emerald-400 text-emerald-700' : 'bg-white border-pink-200 text-slate-500'
          }`}
        >
          {vocalGuide ? '🔊 Voice On' : '🔇 Music Only'}
        </button>
      </div>

      {/* Active Lyric Stage Card */}
      <div className="glass-card rounded-3xl p-5 text-center space-y-4">
        {/* Progress bar */}
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-pink-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-400 via-pink-500 to-fuchsia-500 transition-all duration-100"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Karaoke words */}
        <div className="min-h-[96px] flex flex-wrap items-center justify-center gap-2 py-2">
          {activeLine.words.map((w, idx) => {
            const isTarget = stageMode === 'rhythm' && idx === activeLine.rhythmTargetIndex;
            const solved = tappedLines[activeLine.id];
            const isLit = idx <= activeWordIdx && playing;
            return (
              <span
                key={`${activeLine.id}-${idx}`}
                className={`rounded-2xl px-3 py-1.5 font-display text-2xl sm:text-3xl font-bold transition-all ${
                  isTarget && !solved
                    ? 'bg-amber-100 border-2 border-dashed border-amber-400 text-amber-600 animate-pulse'
                    : isLit
                    ? 'bg-gradient-to-r from-amber-300 to-pink-300 text-pink-950 scale-110 shadow-md'
                    : 'text-slate-700'
                }`}
              >
                {isTarget && !solved ? '★ ??? ★' : w}
              </span>
            );
          })}
        </div>

        {/* Rhythm Tap Choice Gems */}
        {stageMode === 'rhythm' && (
          <div className="space-y-2">
            <div className="flex justify-center gap-3 text-xs font-extrabold">
              <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-700">Score: {score}</span>
              <span className="rounded-full bg-pink-100 px-3 py-1 text-pink-700">Combo: {combo} 🔥</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {rhythmOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleRhythmTap(opt)}
                  className="gold-btn rounded-2xl py-3 font-display text-base font-bold text-amber-950"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleTogglePlay}
            className="pink-btn inline-flex items-center gap-2 rounded-2xl px-7 py-3.5 font-display text-lg font-bold text-white"
          >
            {playing ? <Square className="h-5 w-5 fill-white" /> : <Play className="h-5 w-5 fill-white" />}
            {playing ? 'Stop' : 'Play Stage!'}
          </button>
          <button
            type="button"
            onClick={() => speakText(activeLine.words.join(' '))}
            className="ice-btn inline-flex items-center gap-1.5 rounded-2xl px-4 py-3.5 font-display text-sm font-bold text-white"
            aria-label="Speak line"
          >
            <Volume2 className="h-5 w-5" /> Speak
          </button>
        </div>

        {finished && (
          <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-200 p-3 font-display text-sm font-bold text-emerald-700 flex items-center justify-center gap-2 animate-pop-in">
            <Sparkles className="h-4 w-4" /> Encore! You earned +3⭐ +8💎! 🎉
          </div>
        )}
      </div>

      {/* Song Selector */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <h3 className="font-display text-base font-bold text-pink-700 flex items-center gap-1.5">
            <Music className="h-4 w-4" /> Setlist ({SONGS.length} Songs)
          </h3>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {([
            { id: 'all', label: `All (${SONGS.length})`, emoji: '🎶' },
            { id: 'classic', label: `CoComelon Classics (${SONGS.filter((s) => s.category === 'classic').length})`, emoji: '🍉' },
            { id: 'original', label: `Elsa & Golden Pop (${SONGS.filter((s) => s.category !== 'classic').length})`, emoji: '🌟' },
          ] as const).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                playCrystalTap();
                setSongFilter(f.id);
              }}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-extrabold border-2 transition-all ${
                songFilter === f.id
                  ? 'bg-pink-500 border-pink-500 text-white shadow-sm'
                  : 'bg-white border-pink-200 text-slate-600'
              }`}
            >
              {f.emoji} {f.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {SONGS.filter((s) => songFilter === 'all' || (s.category ?? 'original') === songFilter).map((song) => {
            const active = song.id === selectedSong.id;
            const mastered = progress.masteredSongs.includes(song.id);
            return (
              <button
                key={song.id}
                type="button"
                onClick={() => handlePickSong(song)}
                className={`flex items-center gap-3 rounded-3xl p-3.5 text-left transition-all border-2 active:scale-[0.98] ${
                  active
                    ? `bg-gradient-to-r ${song.color} border-white text-white shadow-lg`
                    : 'glass-card border-white text-slate-800'
                }`}
              >
                <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl ${active ? 'bg-white/25' : 'bg-pink-50'}`}>
                  {song.emoji}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="font-display text-base font-bold truncate">{song.title}</h4>
                  <p className={`text-[11px] font-semibold truncate ${active ? 'text-white/95' : 'text-slate-500'}`}>
                    {song.subtitle}
                  </p>
                </div>
                {mastered && <CheckCircle2 className={`h-5 w-5 shrink-0 ${active ? 'text-white' : 'text-emerald-500'}`} />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
