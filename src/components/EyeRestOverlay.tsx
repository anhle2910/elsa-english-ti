import { Eye, Heart } from 'lucide-react';

interface EyeRestOverlayProps {
  open: boolean;
  childName: string;
  onUnlockMore: () => void;
}

export function EyeRestOverlay({ open, childName, onUnlockMore }: EyeRestOverlayProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-br from-pink-200/95 via-rose-100/95 to-sky-200/95 p-6 backdrop-blur-md">
      <div className="glass-card max-w-sm rounded-3xl p-7 text-center animate-pop-in">
        <img
          src="./images/elsa-queen.png"
          alt="Queen Elsa"
          className="mx-auto h-32 w-32 rounded-full object-cover ring-4 ring-white shadow-lg animate-float"
        />
        <div className="mx-auto mt-4 flex h-10 w-10 items-center justify-center rounded-full bg-pink-100 text-pink-600">
          <Eye className="h-5 w-5" />
        </div>
        <h2 className="mt-2 font-display text-2xl font-bold text-pink-700">
          Time to Rest Your Eyes!
        </h2>
        <p className="mt-2 text-sm font-semibold text-slate-600 leading-relaxed">
          Awesome learning today, sweetie! Drink some water, stretch like a butterfly, and look out the window for a little while.
        </p>
        <p className="mt-1 text-xs font-semibold text-pink-500 flex items-center justify-center gap-1">
          <Heart className="h-3.5 w-3.5 fill-pink-500" /> Hẹn gặp lại bé vào ngày mai nhé!
        </p>
        <button
          type="button"
          onClick={onUnlockMore}
          className="mt-5 rounded-2xl bg-white px-5 py-2.5 text-xs font-bold text-pink-600 border-2 border-pink-200 shadow-sm hover:bg-pink-50"
        >
          Phụ huynh mở thêm thời gian (+15 phút)
        </button>
      </div>
    </div>
  );
}
