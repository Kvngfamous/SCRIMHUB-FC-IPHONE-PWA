import React from 'react';
import { ShieldCheck, MessageSquare, Users } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface SignInScreenProps {
  onSignIn: () => Promise<void>;
  loading: boolean;
  error: string | null;
}

export const SignInScreen: React.FC<SignInScreenProps> = ({ onSignIn, loading, error }) => {
  return (
    <div className="min-h-screen bg-[#0A0D10] text-[#F3F6F9] flex flex-col justify-between relative overflow-hidden">
      {/* Stadium hero backdrop */}
      <div className="absolute inset-x-0 top-0 h-[56vh] min-h-[340px] max-h-[540px] bg-[#0A0D10]">
        <img
          src="/src/assets/images/scrimhub_hero_pitch_1798019136748.jpg"
          alt="Night football pitch illuminated with electric green perimeter lights"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0A0D10]/55 via-[#0A0D10]/50 to-[#0A0D10]" />
      </div>

      {/* Top safe-area bar */}
      <header className="relative z-10 flex items-center justify-between gap-4 px-5 pt-safe pb-3 max-w-5xl w-full mx-auto">
        <span className="font-display text-2xl font-bold tracking-tight text-[#F3F6F9] whitespace-nowrap shrink-0">
          ScrimHub <span className="text-[#00E676]">FC</span>
        </span>
        <PWAInstallButton variant="compact" />
      </header>

      {/* Main sign-in card */}
      <main className="relative z-10 w-full max-w-md mx-auto px-5 pb-safe pt-28 flex-1 flex flex-col justify-end sm:justify-center">
        <div className="mb-8">
          <h1 className="font-display text-5xl sm:text-6xl font-bold leading-[0.95] tracking-tight text-[#F3F6F9] [text-wrap:balance]">
            Verified eFootball Scrims.
          </h1>
          <p className="mt-3 text-[15px] text-[#96A3B3] leading-relaxed max-w-[36ch]">
            Find ranked and friendly rooms across iPhone and Android. Join live, unlock room codes, and chat in real time.
          </p>
        </div>

        <div className="space-y-2.5 mb-7 text-sm text-[#C8D2DE]">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-4 h-4 text-[#00E676] shrink-0" />
            <span>Clean Rating &amp; reliability checks before kickoff</span>
          </div>
          <div className="flex items-center gap-3">
            <Users className="w-4 h-4 text-[#00E676] shrink-0" />
            <span>Live cross-platform lobbies synced with Android</span>
          </div>
          <div className="flex items-center gap-3">
            <MessageSquare className="w-4 h-4 text-[#00E676] shrink-0" />
            <span>Private room codes &amp; instant match chat</span>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-red-500/12 border border-red-500/30 px-4 py-3 text-xs text-red-200 leading-relaxed">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={() => void onSignIn()}
          disabled={loading}
          className="w-full min-h-[52px] rounded-2xl bg-[#00E676] text-[#04140B] font-bold text-[15px] flex items-center justify-center gap-3 hover:bg-[#26EC8B] active:scale-[0.98] disabled:opacity-60 transition"
        >
          <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#04140B"
              d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.24-.92 2.29-1.97 2.99v2.48h3.18c1.86-1.72 2.93-4.25 2.93-7.24 0-.7-.06-1.08-.23-1.15Z"
            />
            <path
              fill="#04140B"
              fillOpacity="0.82"
              d="M12.17 21.5c2.66 0 4.89-.88 6.52-2.39l-3.18-2.48c-.88.59-2 .94-3.34.94-2.57 0-4.74-1.74-5.52-4.08H3.36v2.56c1.62 3.22 4.96 5.45 8.81 5.45Z"
            />
            <path
              fill="#04140B"
              fillOpacity="0.65"
              d="M6.65 13.49a5.88 5.88 0 0 1 0-3.78V7.15H3.36a9.84 9.84 0 0 0 0 8.9l3.29-2.56Z"
            />
            <path
              fill="#04140B"
              fillOpacity="0.9"
              d="M12.17 5.63c1.45 0 2.75.5 3.77 1.48l2.83-2.83C17.05 2.68 14.82 1.7 12.17 1.7 8.32 1.7 4.98 3.93 3.36 7.15l3.29 2.56c.78-2.34 2.95-4.08 5.52-4.08Z"
            />
          </svg>
          <span>{loading ? 'Signing in...' : 'Continue with Google'}</span>
        </button>

        <div className="mt-4">
          <PWAInstallButton variant="card" />
        </div>

        <p className="mt-6 text-center text-xs text-[#6C7A8B]">
          Use your same Google account to share profile &amp; chats with Android.
        </p>
      </main>
    </div>
  );
};
