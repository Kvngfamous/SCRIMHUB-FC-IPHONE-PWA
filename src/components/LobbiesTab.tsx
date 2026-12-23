import React, { useMemo, useState } from 'react';
import { Lock, Plus, ShieldCheck, Trophy, X } from 'lucide-react';
import {
  REGIONS,
  type CreateLobbyInput,
  type Lobby,
  type PublicProfile,
} from '@/src/types/scrimhub';
import {
  formatLobbyFormatLabel,
  formatPlatformLabel,
  formatRelativeTime,
} from '@/src/lib/codes';
import { timestampToMillis } from '@/src/lib/firestore';
import { ClubCrest } from './ClubCrest';
import { HostLobbySheet } from './HostLobbySheet';

interface LobbiesTabProps {
  myProfile: PublicProfile;
  lobbies: Lobby[];
  onlineCount: number;
  loading: boolean;
  onCreateLobby: (input: CreateLobbyInput) => Promise<void>;
  onJoinLobby: (lobby: Lobby) => Promise<void>;
  onCloseLobby: (lobbyId: string) => Promise<void>;
  onOpenMatchRoom: (lobby: Lobby) => void;
}

type FormatFilter = 'all' | '1_match' | 'bo3' | 'ladder';

export const LobbiesTab: React.FC<LobbiesTabProps> = ({
  myProfile,
  lobbies,
  onlineCount,
  loading,
  onCreateLobby,
  onJoinLobby,
  onCloseLobby,
  onOpenMatchRoom,
}) => {
  const [showHostSheet, setShowHostSheet] = useState(false);
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('all');
  const [regionFilter, setRegionFilter] = useState<string>('all');
  const [openOnly, setOpenOnly] = useState(false);
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [closingId, setClosingId] = useState<string | null>(null);

  const filteredLobbies = useMemo(() => {
    return lobbies.filter((lobby) => {
      if (openOnly && lobby.status !== 'open') return false;
      if (regionFilter !== 'all' && lobby.hostRegion !== regionFilter) return false;
      if (formatFilter === '1_match' && lobby.format !== '1_match') return false;
      if (formatFilter === 'bo3' && lobby.format !== 'bo3') return false;
      if (formatFilter === 'ladder' && !lobby.isRankedLadder) return false;
      return true;
    });
  }, [lobbies, formatFilter, regionFilter, openOnly]);

  const myActiveLobby = useMemo(
    () =>
      lobbies.find(
        (l) =>
          l.status !== 'closed' &&
          (l.hostId === myProfile.userId || l.guestId === myProfile.userId)
      ) ?? null,
    [lobbies, myProfile.userId]
  );

  const openCount = useMemo(
    () => lobbies.filter((l) => l.status === 'open').length,
    [lobbies]
  );

  const handleJoin = async (lobby: Lobby) => {
    setJoiningId(lobby.id);
    try {
      await onJoinLobby(lobby);
    } finally {
      setJoiningId(null);
    }
  };

  const handleClose = async (lobbyId: string) => {
    setClosingId(lobbyId);
    try {
      await onCloseLobby(lobbyId);
    } finally {
      setClosingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Compact live summary + primary Host action */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5 text-sm">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#F3F6F9] tabular-nums">
              <span className="w-2 h-2 rounded-full bg-[#00E676] animate-pulse" aria-hidden="true" />
              {onlineCount} online
            </span>
            <span className="text-[#6C7A8B]" aria-hidden="true">·</span>
            <span className="text-[#96A3B3] tabular-nums">
              {openCount} open {openCount === 1 ? 'room' : 'rooms'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowHostSheet(true)}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-xl bg-[#00E676] text-[#04140B] font-bold text-sm hover:bg-[#26EC8B] active:scale-[0.98] transition whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          Host a Scrim
        </button>
      </div>

      {/* Active user room banner */}
      {myActiveLobby && (
        <div className="rounded-2xl bg-[#181F27] border border-[#00E676]/40 p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#00E676]">
              {myActiveLobby.status === 'matched' ? 'Active Match Room Ready' : 'Your Room Is Waiting'}
            </p>
            <p className="mt-0.5 text-sm font-semibold text-[#F3F6F9] truncate">
              {myActiveLobby.status === 'matched'
                ? myActiveLobby.hostId === myProfile.userId
                  ? `vs ${myActiveLobby.guestName || 'Challenger'}`
                  : `vs ${myActiveLobby.hostName}`
                : `${formatLobbyFormatLabel(myActiveLobby.format)} · Waiting for opponent`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenMatchRoom(myActiveLobby)}
            className="min-h-[40px] px-4 rounded-xl bg-[#00E676] text-[#04140B] font-bold text-xs whitespace-nowrap shrink-0 hover:bg-[#26EC8B] transition"
          >
            Open Room
          </button>
        </div>
      )}

      {/* Filter bar */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#12171D] border border-white/[0.07] shrink-0">
          {(
            [
              { id: 'all', label: 'All' },
              { id: '1_match', label: '1 Match' },
              { id: 'bo3', label: 'BO3' },
              { id: 'ladder', label: 'Ladder' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFormatFilter(tab.id)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                formatFilter === tab.id
                  ? 'bg-[#00E676] text-[#04140B]'
                  : 'text-[#96A3B3] hover:text-[#F3F6F9]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setOpenOnly((v) => !v)}
          className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold border transition whitespace-nowrap shrink-0 ${
            openOnly
              ? 'bg-[#00E676]/15 border-[#00E676] text-[#00E676]'
              : 'bg-[#12171D] border-white/[0.07] text-[#96A3B3] hover:text-[#F3F6F9]'
          }`}
        >
          Open Only
        </button>

        <select
          aria-label="Filter by region"
          value={regionFilter}
          onChange={(e) => setRegionFilter(e.target.value)}
          className="min-h-[44px] px-3 rounded-xl bg-[#12171D] border border-white/[0.07] text-xs font-semibold text-[#F3F6F9] focus:outline-none focus:border-[#00E676] shrink-0"
        >
          <option value="all" className="bg-[#12171D]">All Regions</option>
          {REGIONS.map((region) => (
            <option key={region} value={region} className="bg-[#12171D]">
              {region}
            </option>
          ))}
        </select>
      </div>

      {/* Lobby cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-44 rounded-3xl bg-[#12171D] border border-white/[0.06] animate-pulse"
            />
          ))}
        </div>
      ) : filteredLobbies.length === 0 ? (
        <div className="rounded-3xl bg-[#12171D] border border-white/[0.08] py-14 px-6 text-center">
          <p className="font-display text-2xl font-bold text-[#F3F6F9]">No matching rooms</p>
          <p className="mt-1.5 text-sm text-[#96A3B3] max-w-xs mx-auto">
            {lobbies.length === 0
              ? 'Be the first to host a live scrim room for Android and iPhone players.'
              : 'Try clearing a filter or host your own room right now.'}
          </p>
          <button
            type="button"
            onClick={() => setShowHostSheet(true)}
            className="mt-5 inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl bg-[#00E676] text-[#04140B] font-bold text-sm hover:bg-[#26EC8B] transition"
          >
            <Plus className="w-4 h-4" />
            Host a Scrim
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredLobbies.map((lobby) => {
            const isHost = lobby.hostId === myProfile.userId;
            const isGuest = lobby.guestId === myProfile.userId;
            const isParticipant = isHost || isGuest;
            const isOpen = lobby.status === 'open';
            const meetsCleanReq = myProfile.cleanRating >= (lobby.minCleanRating ?? 0);

            return (
              <article
                key={lobby.id}
                className="rounded-3xl bg-[#12171D] border border-white/[0.08] p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  {/* Host line */}
                  <div className="flex items-start gap-3">
                    <ClubCrest name={lobby.hostName} division={lobby.hostDivision} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-[15px] font-bold text-[#F3F6F9] truncate">
                          {lobby.hostName}
                        </h3>
                        <span
                          className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                            isOpen ? 'text-[#00E676]' : 'text-[#FFB300]'
                          }`}
                        >
                          {isOpen ? 'Open' : 'Matched'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#96A3B3] truncate">
                        {lobby.hostRegion}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        Div {lobby.hostDivision}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        {formatPlatformLabel(lobby.hostPlatform)}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        {formatRelativeTime(timestampToMillis(lobby.createdAt))}
                      </p>
                    </div>
                  </div>

                  {/* Specs as clean unboxed typographic line */}
                  <div className="mt-4 pt-3.5 border-t border-white/[0.06] flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#C8D2DE]">
                    <span className="font-semibold text-[#F3F6F9]">
                      {formatLobbyFormatLabel(lobby.format)}
                    </span>
                    {lobby.isRankedLadder && (
                      <>
                        <span className="text-[#6C7A8B]" aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#FFB300]">
                          <Trophy className="w-3.5 h-3.5" />
                          Ranked Ladder
                        </span>
                      </>
                    )}
                    <span className="text-[#6C7A8B]" aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#00E676]" />
                      {lobby.minCleanRating}+ min
                    </span>
                    <span className="text-[#6C7A8B]" aria-hidden="true">·</span>
                    <span>{lobby.hostPlaystyle}</span>
                  </div>

                  {/* Rules text line */}
                  {lobby.rules && lobby.rules.length > 0 && (
                    <p className="mt-2 text-xs text-[#96A3B3] line-clamp-1">
                      {lobby.rules.join(' · ')}
                    </p>
                  )}

                  {/* Privacy state for roomCode */}
                  <div className="mt-3 text-xs text-[#6C7A8B] flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {isParticipant
                        ? `Room code unlocked in Match Room`
                        : isOpen
                          ? 'Room code unlocks after joining'
                          : `In match with ${lobby.guestName || 'opponent'}`}
                    </span>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex items-center gap-2 pt-1">
                  {isHost ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenMatchRoom(lobby)}
                        className="flex-1 min-h-[44px] rounded-xl bg-[#00E676] text-[#04140B] font-bold text-xs hover:bg-[#26EC8B] transition"
                      >
                        {isOpen ? 'Open Room' : 'Enter Match'}
                      </button>
                      <button
                        type="button"
                        disabled={closingId === lobby.id}
                        onClick={() => void handleClose(lobby.id)}
                        className="min-h-[44px] px-4 rounded-xl bg-white/[0.06] text-[#F3F6F9] font-semibold text-xs hover:bg-red-500/20 hover:text-red-200 disabled:opacity-50 transition inline-flex items-center gap-1.5"
                      >
                        <X className="w-3.5 h-3.5" />
                        {closingId === lobby.id ? 'Closing...' : 'Close Room'}
                      </button>
                    </>
                  ) : isGuest ? (
                    <button
                      type="button"
                      onClick={() => onOpenMatchRoom(lobby)}
                      className="w-full min-h-[44px] rounded-xl bg-[#FFB300] text-[#1A1200] font-bold text-xs hover:brightness-110 transition"
                    >
                      Enter Active Match Room
                    </button>
                  ) : isOpen ? (
                    <button
                      type="button"
                      disabled={joiningId === lobby.id || !meetsCleanReq}
                      onClick={() => void handleJoin(lobby)}
                      className="w-full min-h-[44px] rounded-xl bg-[#00E676] text-[#04140B] font-bold text-sm hover:bg-[#26EC8B] active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed transition"
                    >
                      {!meetsCleanReq
                        ? `Requires ${lobby.minCleanRating}+ Clean Rating`
                        : joiningId === lobby.id
                          ? 'Joining...'
                          : 'Join Room'}
                    </button>
                  ) : (
                    <div className="w-full min-h-[44px] rounded-xl bg-white/[0.04] text-[#6C7A8B] text-xs font-semibold flex items-center justify-center">
                      Match in progress
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {showHostSheet && (
        <HostLobbySheet
          onClose={() => setShowHostSheet(false)}
          onCreate={onCreateLobby}
        />
      )}
    </div>
  );
};
