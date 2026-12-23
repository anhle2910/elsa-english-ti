import { useEffect, useState } from 'react';
import { Download, Sparkles, X } from 'lucide-react';
import { isStandalonePwa } from '../utils/pwa';
import { playCrystalTap } from '../utils/sound';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'elsa_pwa_install_dismissed_v1';

interface PwaBannerProps {
  updateReady?: boolean;
}

export function PwaBanner({ updateReady = false }: PwaBannerProps) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (isStandalonePwa()) return;

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    playCrystalTap();
    await deferredPrompt.prompt();
    try {
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    } catch {
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore
    }
  };

  return (
    <>
      {updateReady && (
        <div className="mb-3 rounded-2xl bg-emerald-100 border-2 border-emerald-300 px-3.5 py-2 text-center text-xs font-extrabold text-emerald-800 flex items-center justify-center gap-1.5 animate-pop-in">
          <Sparkles className="h-4 w-4" /> Đã có bản cập nhật mới — đang làm mới! ✨
        </div>
      )}

      {!isStandalonePwa() && deferredPrompt && !dismissed && (
        <div className="mb-3 glass-card flex items-center gap-3 rounded-3xl p-3 border-pink-200 animate-pop-in">
          <img
            src="./icons/icon-192.png"
            alt="Elsa English"
            className="h-11 w-11 shrink-0 rounded-2xl object-cover shadow-sm"
          />
          <div className="min-w-0 flex-1">
            <p className="font-display text-sm font-bold text-pink-700 leading-tight">
              Cài App ra màn hình chính
            </p>
            <p className="text-[11px] font-semibold text-slate-500">
              Học offline mượt mà & tự cập nhật!
            </p>
          </div>
          <button
            type="button"
            onClick={handleInstall}
            className="pink-btn inline-flex shrink-0 items-center gap-1 rounded-2xl px-3.5 py-2 font-display text-xs font-bold text-white"
          >
            <Download className="h-3.5 w-3.5" /> Cài App 📲
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-pink-50 text-pink-500"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </>
  );
}
