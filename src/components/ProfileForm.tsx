import React, { useState } from 'react';
import {
  DIVISIONS,
  PLATFORMS,
  PLAYSTYLES,
  REGIONS,
  type Platform,
  type Playstyle,
  type ProfileFormInput,
  type PublicProfile,
  type Region,
} from '@/src/types/scrimhub';
import { generatePlayerCode } from '@/src/lib/codes';

interface ProfileFormProps {
  uid: string;
  initialProfile?: PublicProfile | null;
  submitLabel: string;
  heading?: string;
  subtitle?: string;
  onSubmit: (input: ProfileFormInput) => Promise<void>;
  onCancel?: () => void;
}

export const ProfileForm: React.FC<ProfileFormProps> = ({
  uid,
  initialProfile,
  submitLabel,
  heading,
  subtitle,
  onSubmit,
  onCancel,
}) => {
  const [username, setUsername] = useState(initialProfile?.username ?? '');
  const [platform, setPlatform] = useState<Platform>(initialProfile?.platform ?? 'mobile');
  const [region, setRegion] = useState<Region>(
    (REGIONS.includes(initialProfile?.region as Region)
      ? initialProfile?.region
      : 'Lagos') as Region
  );
  const [division, setDivision] = useState<number>(initialProfile?.division ?? 5);
  const [playstyle, setPlaystyle] = useState<Playstyle>(
    (PLAYSTYLES.includes(initialProfile?.playstyle as Playstyle)
      ? initialProfile?.playstyle
      : 'Quick Counter') as Playstyle
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const playerCode = initialProfile?.playerCode || generatePlayerCode(uid);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = username.trim();
    if (!trimmed) {
      setError('Enter your eFootball display name (1–30 characters).');
      return;
    }
    if (trimmed.length > 30) {
      setError('Username must be 30 characters or fewer.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSubmit({
        username: trimmed,
        platform,
        region,
        division,
        playstyle,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
      {(heading || subtitle) && (
        <div>
          {heading && (
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#F3F6F9]">
              {heading}
            </h1>
          )}
          {subtitle && (
            <p className="mt-1.5 text-sm text-[#96A3B3] leading-relaxed">{subtitle}</p>
          )}
        </div>
      )}

      {/* Fresh player ID preview */}
      <div className="rounded-2xl bg-[#0A0D10] border border-white/[0.08] p-4 flex items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#96A3B3]">Assigned Player Code</p>
          <p className="mt-0.5 font-mono text-lg font-bold tracking-wider text-[#00E676]">
            {playerCode}
          </p>
        </div>
        {!initialProfile && (
          <div className="text-right font-mono text-xs text-[#96A3B3] tabular-nums">
            <p className="text-[#F3F6F9] font-semibold">0W · 0D · 0L</p>
            <p>Fresh verified card</p>
          </div>
        )}
      </div>

      {/* Username */}
      <div>
        <label htmlFor="profile-username" className="block text-xs font-semibold text-[#C8D2DE] mb-1.5">
          Username
        </label>
        <input
          id="profile-username"
          type="text"
          value={username}
          maxLength={30}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Your in-game eFootball tag"
          autoComplete="nickname"
          className="w-full min-h-[48px] px-4 rounded-xl bg-[#0A0D10] border border-white/[0.12] text-[15px] text-[#F3F6F9] placeholder:text-[#6C7A8B] focus:outline-none focus:border-[#00E676] transition"
        />
        <p className="mt-1 text-right text-xs text-[#6C7A8B] font-mono tabular-nums">
          {username.trim().length}/30
        </p>
      </div>

      {/* Platform */}
      <div>
        <span className="block text-xs font-semibold text-[#C8D2DE] mb-1.5">Platform</span>
        <div className="grid grid-cols-3 gap-2">
          {PLATFORMS.map((p) => {
            const active = platform === p.value;
            return (
              <button
                key={p.value}
                type="button"
                onClick={() => setPlatform(p.value)}
                className={`min-h-[44px] rounded-xl text-sm font-semibold border transition ${
                  active
                    ? 'bg-[#00E676] border-[#00E676] text-[#04140B]'
                    : 'bg-[#0A0D10] border-white/[0.1] text-[#C8D2DE] hover:border-white/25'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Region & Division */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="profile-region" className="block text-xs font-semibold text-[#C8D2DE] mb-1.5">
            Region
          </label>
          <select
            id="profile-region"
            value={region}
            onChange={(e) => setRegion(e.target.value as Region)}
            className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#0A0D10] border border-white/[0.12] text-[15px] text-[#F3F6F9] focus:outline-none focus:border-[#00E676] transition"
          >
            {REGIONS.map((r) => (
              <option key={r} value={r} className="bg-[#12171D]">
                {r}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="profile-division" className="block text-xs font-semibold text-[#C8D2DE] mb-1.5">
            eFootball Division
          </label>
          <select
            id="profile-division"
            value={division}
            onChange={(e) => setDivision(Number(e.target.value))}
            className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#0A0D10] border border-white/[0.12] text-[15px] text-[#F3F6F9] font-mono tabular-nums focus:outline-none focus:border-[#00E676] transition"
          >
            {DIVISIONS.map((d) => (
              <option key={d} value={d} className="bg-[#12171D]">
                Division {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Playstyle */}
      <div>
        <span className="block text-xs font-semibold text-[#C8D2DE] mb-1.5">Playstyle</span>
        <div className="grid grid-cols-2 gap-2">
          {PLAYSTYLES.map((style) => {
            const active = playstyle === style;
            return (
              <button
                key={style}
                type="button"
                onClick={() => setPlaystyle(style)}
                className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold border transition text-center whitespace-nowrap truncate ${
                  active
                    ? 'bg-[#00E676]/15 border-[#00E676] text-[#00E676]'
                    : 'bg-[#0A0D10] border-white/[0.1] text-[#C8D2DE] hover:border-white/25'
                }`}
              >
                {style}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/12 border border-red-500/30 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      )}

      <div className="flex items-center gap-3 pt-1">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 min-h-[48px] rounded-xl bg-white/[0.06] text-[#F3F6F9] font-semibold text-sm hover:bg-white/[0.1] transition"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={saving}
          className="flex-[2] min-h-[48px] rounded-xl bg-[#00E676] text-[#04140B] font-bold text-sm hover:bg-[#26EC8B] active:scale-[0.98] disabled:opacity-60 transition"
        >
          {saving ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
};
