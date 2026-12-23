import React, { useState } from 'react';
import { Download, Share, PlusSquare, X } from 'lucide-react';
import { usePWAInstall } from '@/src/hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handlePress = () => {
    if (isInstallable) {
      void install();
    } else {
      setShowIOSGuide(true);
    }
  };

  if (!isInstallable && !isIOS && variant === 'compact') {
    return null;
  }

  return (
    <>
      {variant === 'compact' ? (
        <button
          type="button"
          onClick={handlePress}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl bg-[#12171D] border border-white/[0.1] text-xs font-semibold text-[#F3F6F9] hover:bg-[#181F27] active:scale-[0.98] transition whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5 text-[#00E676]" />
          {isInstallable ? 'Install' : 'Add App'}
        </button>
      ) : (
        <button
          type="button"
          onClick={handlePress}
          className="w-full flex items-center justify-between gap-3 min-h-[52px] px-4 py-3 rounded-2xl bg-[#12171D] border border-white/[0.08] text-left hover:bg-[#181F27] active:scale-[0.99] transition"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#00E676]/12 flex items-center justify-center shrink-0">
              <Download className="w-4 h-4 text-[#00E676]" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#F3F6F9] truncate">Install ScrimHub FC</p>
              <p className="text-xs text-[#96A3B3] truncate">
                {isIOS ? 'Add to your iPhone Home Screen' : 'Launch fullscreen like a native app'}
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-[#00E676] whitespace-nowrap shrink-0">
            {isInstallable ? 'Install' : 'How'}
          </span>
        </button>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="animate-sheet-up w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl bg-[#12171D] border border-white/[0.1] p-6 pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-5 sm:hidden" />
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-2xl font-bold tracking-tight text-[#F3F6F9]">
                  Add to Home Screen
                </h3>
                <p className="mt-1 text-xs text-[#96A3B3]">
                  Run ScrimHub FC fullscreen on iPhone with instant launch.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close install guide"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#96A3B3] hover:text-[#F3F6F9] hover:bg-white/[0.06] transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-3">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-[#0A0D10] border border-white/[0.06]">
                <Share className="w-5 h-5 text-[#00E676] shrink-0" />
                <p className="text-sm text-[#F3F6F9]">
                  1. Tap the <span className="font-semibold">Share</span> button in Safari’s toolbar.
                </p>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-[#0A0D10] border border-white/[0.06]">
                <PlusSquare className="w-5 h-5 text-[#FFB300] shrink-0" />
                <p className="text-sm text-[#F3F6F9]">
                  2. Scroll down and tap <span className="font-semibold">Add to Home Screen</span>.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full min-h-[48px] rounded-xl bg-[#00E676] text-[#04140B] font-bold text-sm hover:bg-[#26EC8B] active:scale-[0.98] transition"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};
