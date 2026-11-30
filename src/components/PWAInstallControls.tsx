import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useFlock } from '../context/FlockContext';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{
  variant?: 'compact' | 'menu' | 'full';
  onAfterTrigger?: () => void;
}> = ({ variant = 'menu', onAfterTrigger }) => {
  const { s } = useFlock();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        onAfterTrigger?.();
        return;
      }
    }
    setShowGuideModal(true);
  };

  return (
    <>
      {variant === 'compact' ? (
        <button
          type="button"
          onClick={handleClick}
          title={s.installAndroidAppAction}
          aria-label={s.installAndroidAppAction}
          className="inline-flex items-center gap-1 p-2 sm:px-2.5 sm:py-1.5 rounded-xl border border-[var(--emerald)]/40 bg-[var(--emerald-container)] text-[var(--on-emerald-container)] text-xs font-semibold cursor-pointer hover:opacity-90 shrink-0"
        >
          <Download className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
          <span className="hidden lg:inline">{s.installAndroidAppAction}</span>
        </button>
      ) : variant === 'full' ? (
        <button
          type="button"
          onClick={handleClick}
          className="w-full py-3 px-4 rounded-2xl border border-[var(--emerald)]/40 bg-[var(--emerald-container)] text-[var(--on-emerald-container)] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer hover:opacity-95 transition"
        >
          <Smartphone className="w-4 h-4" />
          <span>{s.installAndroidAppAction}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--emerald-container)]/70 text-[var(--on-emerald-container)] hover:opacity-90 cursor-pointer"
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span className="truncate">{s.installAndroidAppAction}</span>
        </button>
      )}

      {showGuideModal && (
        <div
          className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-[var(--outline)] bg-[var(--card)] text-[var(--ink)] p-5 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-[var(--emerald-container)] text-[var(--on-emerald-container)] flex items-center justify-center">
                  <Smartphone className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold">{s.installAppGuideTitle}</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="p-1.5 rounded-xl hover:bg-[var(--card-hi)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3.5 text-xs leading-relaxed whitespace-pre-line">
              {isIOS ? s.installAppIOSSteps : s.installAppAndroidSteps}
            </div>

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full py-2.5 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-xs font-semibold cursor-pointer hover:opacity-95"
            >
              {s.closeAction}
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const { s } = useFlock();
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="no-print fixed bottom-20 md:bottom-4 start-4 z-40 flex items-center gap-2 rounded-xl bg-amber-600 text-white px-3 py-1.5 text-[11px] font-semibold shadow-lg">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>{s.offlineBannerMsg}</span>
    </div>
  );
};
