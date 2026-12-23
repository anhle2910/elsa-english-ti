import { useMemo } from 'react';

const PARTICLES = [
  { id: 0, char: '❄️', left: '5%', delay: '0s', dur: '15s', size: '18px' },
  { id: 1, char: '🌸', left: '16%', delay: '3s', dur: '19s', size: '15px' },
  { id: 2, char: '💎', left: '28%', delay: '5.5s', dur: '17s', size: '14px' },
  { id: 3, char: '❄️', left: '42%', delay: '1.2s', dur: '20s', size: '19px' },
  { id: 4, char: '🩵', left: '55%', delay: '7.5s', dur: '18s', size: '14px' },
  { id: 5, char: '✨', left: '68%', delay: '4s', dur: '16s', size: '14px' },
  { id: 6, char: '❄️', left: '81%', delay: '2s', dur: '19s', size: '18px' },
  { id: 7, char: '💗', left: '91%', delay: '9.5s', dur: '21s', size: '14px' },
  { id: 8, char: '❄️', left: '95%', delay: '6s', dur: '17s', size: '15px' },
];

export function FloatingMagic() {
  const items = useMemo(() => PARTICLES, []);
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {items.map((p) => (
        <span
          key={p.id}
          className="absolute -top-8 select-none opacity-65"
          style={{
            left: p.left,
            fontSize: p.size,
            animation: `driftDown ${p.dur} linear ${p.delay} infinite`,
          }}
        >
          {p.char}
        </span>
      ))}
    </div>
  );
}
