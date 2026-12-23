import { useState } from 'react';
import { cleanWordForSpeech, speakWord } from '../utils/speech';
import { playCrystalTap } from '../utils/sound';

interface InteractiveWordTextProps {
  text: string;
  className?: string;
  wordClassName?: string;
  activeWordIndex?: number;
  highlightToken?: string;
  slow?: boolean;
}

export function InteractiveWordText({
  text,
  className = '',
  wordClassName = '',
  activeWordIndex,
  highlightToken,
  slow = false,
}: InteractiveWordTextProps) {
  const [tappedIdx, setTappedIdx] = useState<number | null>(null);
  const tokens = text.split(' ');

  const handleTap = (token: string, idx: number) => {
    const clean = cleanWordForSpeech(token);
    if (!clean) return;
    playCrystalTap();
    setTappedIdx(idx);
    speakWord(clean, slow);
    window.setTimeout(() => {
      setTappedIdx((prev) => (prev === idx ? null : prev));
    }, 650);
  };

  return (
    <span className={`inline-flex flex-wrap items-center gap-x-1.5 gap-y-1 ${className}`}>
      {tokens.map((tok, idx) => {
        const isActive = activeWordIndex === idx || tappedIdx === idx;
        const isHighlight =
          highlightToken && cleanWordForSpeech(tok).toLowerCase() === cleanWordForSpeech(highlightToken).toLowerCase();
        return (
          <button
            key={`${tok}-${idx}`}
            type="button"
            onClick={() => handleTap(tok, idx)}
            className={`cursor-pointer rounded-lg px-1 py-0.5 transition-all active:scale-95 ${
              isActive
                ? 'bg-amber-300 text-pink-900 scale-105 shadow-sm'
                : isHighlight
                ? 'bg-pink-200 text-pink-900 font-extrabold'
                : 'hover:bg-pink-100/80'
            } ${wordClassName}`}
          >
            {tok}
          </button>
        );
      })}
    </span>
  );
}
