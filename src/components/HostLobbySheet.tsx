import React, { useState } from 'react';
import { X } from 'lucide-react';
import {
  PRESET_RULES,
  type CreateLobbyInput,
  type LobbyFormat,
} from '@/src/types/scrimhub';
import { sanitizeRoomCode } from '@/src/lib/codes';

interface HostLobbySheetProps {
  onClose: () => void;
  onCreate: (input: CreateLobbyInput) => Promise<void>;
}

export const HostLobbySheet: React.FC<HostLobbySheetProps> = ({ onClose, onCreate }) => {
  const [roomCode, setRoomCode] = useState('');
  const [format, setFormat] = useState<LobbyFormat>('1_match');
  const [isRankedLadder, setIsRankedLadder] = useState(false);
  const [selectedRules, setSelectedRules] = useState<string[]>(['PA1/PA2 Only', 'No Back-Passing']);
  const [minCleanRating, setMinCleanRating] = useState(70);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleRule = (rule: string) => {
    setSelectedRules((prev) =>
      prev.includes(rule) ? prev.filter((r) => r !== rule) : [...prev, rule].slice(0, 6)
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeRoomCode(roomCode);
    if (cleaned.length < 4) {
      setError('Enter a valid eFootball Friend Match room code (at least 4 characters).');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onCreate({
        roomCode: cleaned,
        format,
        isRankedLadder,
        rules: selectedRules,
        minCleanRating,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create lobby.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#12171D] border border-white/[0.1] p-5 sm:p-6 pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-4 sm:hidden" />

        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#F3F6F9]">
              Host a Scrim
            </h2>
            <p className="mt-0.5 text-xs text-[#96A3B3]">
              Your room code stays hidden until a player joins.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close host sheet"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#96A3B3] hover:text-[#F3F6F9] hover:bg-white/[0.06]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
          {/* eFootball Room Code */}
          <div>
            <label htmlFor="host-room-code" className="block text-xs font-semibold text-[#C8D2DE] mb-1.5">
              eFootball Friend Match Code
            </label>
            <input
              id="host-room-code"
              type="text"
              value={roomCode}
              maxLength={24}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              placeholder="e.g. 0421-8892"
              className="w-full min-h-[52px] px-4 rounded-xl bg-[#0A0D10] border border-white/[0.12] font-mono text-lg tracking-wider text-[#00E676] placeholder:text-[#6C7A8B] focus:outline-none focus:border-[#00E676] transition"
            />
          </div>

          {/* Match Format */}
          <div>
            <span className="block text-xs font-semibold text-[#C8D2DE] mb-1.5">Format</span>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { value: '1_match', label: '1 Match' },
                  { value: 'bo3', label: 'Best of 3' },
                ] as const
              ).map((opt) => {
                const active = format === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFormat(opt.value)}
                    className={`min-h-[44px] rounded-xl text-sm font-semibold border transition ${
                      active
                        ? 'bg-[#00E676] border-[#00E676] text-[#04140B]'
                        : 'bg-[#0A0D10] border-white/[0.1] text-[#C8D2DE] hover:border-white/25'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ranked Ladder toggle */}
          <button
            type="button"
            onClick={() => setIsRankedLadder((v) => !v)}
            className="w-full flex items-center justify-between gap-4 min-h-[52px] px-4 rounded-xl bg-[#0A0D10] border border-white/[0.1] text-left"
          >
            <div>
              <p className="text-sm font-semibold text-[#F3F6F9]">Ranked Ladder Scrim</p>
              <p className="text-xs text-[#96A3B3]">Mark room for verified ladder players</p>
            </div>
            <div
              className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                isRankedLadder ? 'bg-[#FFB300]' : 'bg-white/15'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-[#0A0D10] transition-transform ${
                  isRankedLadder ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </div>
          </button>

          {/* Min clean rating */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="min-clean-rating" className="text-xs font-semibold text-[#C8D2DE]">
                Minimum Clean Rating
              </label>
              <span className="font-mono text-sm font-bold text-[#00E676] tabular-nums">
                {minCleanRating}+
              </span>
            </div>
            <input
              id="min-clean-rating"
              type="range"
              min={0}
              max={100}
              step={5}
              value={minCleanRating}
              onChange={(e) => setMinCleanRating(Number(e.target.value))}
              className="w-full accent-[#00E676] h-2 bg-white/10 rounded-lg cursor-pointer"
            />
          </div>

          {/* House Rules */}
          <div>
            <span className="block text-xs font-semibold text-[#C8D2DE] mb-1.5">
              Match Rules (up to 6)
            </span>
            <div className="grid grid-cols-2 gap-2">
              {PRESET_RULES.map((rule) => {
                const active = selectedRules.includes(rule);
                return (
                  <button
                    key={rule}
                    type="button"
                    onClick={() => toggleRule(rule)}
                    className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold border transition text-left truncate ${
                      active
                        ? 'bg-[#00E676]/15 border-[#00E676] text-[#00E676]'
                        : 'bg-[#0A0D10] border-white/[0.1] text-[#96A3B3] hover:text-[#F3F6F9]'
                    }`}
                  >
                    {rule}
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

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[52px] rounded-2xl bg-[#00E676] text-[#04140B] font-bold text-[15px] hover:bg-[#26EC8B] active:scale-[0.98] disabled:opacity-60 transition"
          >
            {submitting ? 'Opening Room...' : 'Publish Scrim Room'}
          </button>
        </form>
      </div>
    </div>
  );
};
