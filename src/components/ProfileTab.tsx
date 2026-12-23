import React, { useState } from 'react';
import { Check, Copy, LogOut, Pencil, X } from 'lucide-react';
import type { ProfileFormInput, PublicProfile } from '@/src/types/scrimhub';
import { formatPlatformLabel } from '@/src/lib/codes';
import { ClubCrest } from './ClubCrest';
import { ProfileForm } from './ProfileForm';
import { PWAInstallButton } from './PWAInstallButton';

interface ProfileTabProps {
  profile: PublicProfile;
  userEmail?: string | null;
  onSaveProfile: (input: ProfileFormInput) => Promise<void>;
  onSignOut: () => Promise<void>;
  onCopy: (text: string, label: string) => void;
}

export const ProfileTab: React.FC<ProfileTabProps> = ({
  profile,
  userEmail,
  onSaveProfile,
  onSignOut,
  onCopy,
}) => {
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopyCode = () => {
    onCopy(profile.playerCode, 'Player code copied');
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      {/* Main verified player card */}
      <section className="rounded-3xl bg-[#12171D] border border-white/[0.08] p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <ClubCrest name={profile.username} division={profile.division} size="lg" />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#F3F6F9] truncate">
              {profile.username}
            </h2>
            <p className="mt-1 text-xs text-[#96A3B3]">
              {profile.region}
              <span className="mx-1.5" aria-hidden="true">·</span>
              Div {profile.division}
              <span className="mx-1.5" aria-hidden="true">·</span>
              {formatPlatformLabel(profile.platform)}
              <span className="mx-1.5" aria-hidden="true">·</span>
              {profile.playstyle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEditing(true)}
            aria-label="Edit profile"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/[0.05] text-[#C8D2DE] hover:text-[#F3F6F9] hover:bg-white/[0.1] transition shrink-0"
          >
            <Pencil className="w-4 h-4" />
          </button>
        </div>

        {/* One-tap player code bar */}
        <button
          type="button"
          onClick={handleCopyCode}
          className="mt-5 w-full min-h-[52px] px-4 rounded-2xl bg-[#0A0D10] border border-white/[0.08] flex items-center justify-between gap-3 hover:border-[#00E676]/50 active:scale-[0.99] transition"
        >
          <div className="text-left">
            <p className="text-[11px] text-[#96A3B3]">Player Code</p>
            <p className="font-mono text-lg font-bold tracking-wider text-[#00E676]">
              {profile.playerCode}
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F3F6F9]">
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[#00E676]" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-[#96A3B3]" />
                <span>Copy</span>
              </>
            )}
          </div>
        </button>

        {/* Verified record */}
        <div className="mt-6 pt-5 border-t border-white/[0.07] grid grid-cols-4 gap-3 text-center">
          <div>
            <p className="font-mono text-2xl font-bold text-[#00E676] tabular-nums">
              {profile.wins}
            </p>
            <p className="mt-0.5 text-xs text-[#96A3B3]">Wins</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-bold text-[#F3F6F9] tabular-nums">
              {profile.draws}
            </p>
            <p className="mt-0.5 text-xs text-[#96A3B3]">Draws</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-bold text-[#96A3B3] tabular-nums">
              {profile.losses}
            </p>
            <p className="mt-0.5 text-xs text-[#96A3B3]">Losses</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-bold text-[#FFB300] tabular-nums">
              {profile.verifiedMatches}
            </p>
            <p className="mt-0.5 text-xs text-[#96A3B3]">Verified</p>
          </div>
        </div>
      </section>

      {/* Trust metrics */}
      <section className="rounded-3xl bg-[#12171D] border border-white/[0.08] p-5 grid grid-cols-3 divide-x divide-white/[0.07] text-center">
        <div className="px-2">
          <p className="font-mono text-xl font-bold text-[#00E676] tabular-nums">
            {profile.cleanRating}
          </p>
          <p className="mt-0.5 text-xs text-[#96A3B3]">Clean Rating</p>
        </div>
        <div className="px-2">
          <p className="font-mono text-xl font-bold text-[#F3F6F9] tabular-nums">
            {profile.reliabilityScore}%
          </p>
          <p className="mt-0.5 text-xs text-[#96A3B3]">Reliability</p>
        </div>
        <div className="px-2">
          <p className="font-mono text-xl font-bold text-[#FFB300] tabular-nums">
            {profile.avgPingBars.toFixed(1)}
          </p>
          <p className="mt-0.5 text-xs text-[#96A3B3]">Avg Ping</p>
        </div>
      </section>

      {/* PWA Install card */}
      <PWAInstallButton variant="card" />

      {/* Account actions */}
      <section className="rounded-3xl bg-[#12171D] border border-white/[0.08] p-5 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#F3F6F9]">Google Account</p>
          <p className="mt-0.5 text-xs text-[#96A3B3] truncate">
            {userEmail || 'Connected to ScrimHub FC'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void onSignOut()}
          className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-white/[0.06] text-xs font-semibold text-[#F3F6F9] hover:bg-red-500/20 hover:text-red-200 transition whitespace-nowrap shrink-0"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </section>

      {/* Edit Profile Sheet */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setEditing(false)}
        >
          <div
            className="animate-sheet-up w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#12171D] border border-white/[0.1] p-5 sm:p-6 pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-4 sm:hidden" />
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-2xl font-bold text-[#F3F6F9]">Edit Profile</h3>
              <button
                type="button"
                onClick={() => setEditing(false)}
                aria-label="Close edit profile"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#96A3B3] hover:text-[#F3F6F9] hover:bg-white/[0.06]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <ProfileForm
              uid={profile.userId}
              initialProfile={profile}
              submitLabel="Save Changes"
              onCancel={() => setEditing(false)}
              onSubmit={async (input) => {
                await onSaveProfile(input);
                setEditing(false);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
