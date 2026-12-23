import React, { useMemo, useState } from 'react';
import { ArrowLeft, MessageSquare, Search } from 'lucide-react';
import {
  DM_QUICK_PRESETS,
  type PublicProfile,
  type RecentDirectPeer,
} from '@/src/types/scrimhub';
import {
  loadRecentDirectPeers,
  saveRecentDirectPeer,
  searchPublicProfiles,
} from '@/src/lib/firestore';
import { formatPlatformLabel, getDirectChatId } from '@/src/lib/codes';
import { getReadableErrorMessage } from '@/src/lib/firebase';
import { ClubCrest } from './ClubCrest';
import { ChatThread } from './ChatThread';

interface PlayersTabProps {
  myProfile: PublicProfile;
  onlinePlayers: PublicProfile[];
  onNotify: (msg: string) => void;
}

export const PlayersTab: React.FC<PlayersTabProps> = ({
  myProfile,
  onlinePlayers,
  onNotify,
}) => {
  const [queryText, setQueryText] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<PublicProfile[] | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [activePeer, setActivePeer] = useState<{
    userId: string;
    username: string;
    playerCode: string;
    region: string;
    platform: string;
    division: number;
  } | null>(null);
  const [recentPeers, setRecentPeers] = useState<RecentDirectPeer[]>(() =>
    loadRecentDirectPeers()
  );

  const onlineOthers = useMemo(
    () => onlinePlayers.filter((p) => p.userId !== myProfile.userId),
    [onlinePlayers, myProfile.userId]
  );

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = queryText.trim();
    if (!trimmed) {
      setSearchResults(null);
      setSearchError(null);
      return;
    }

    setSearching(true);
    setSearchError(null);
    try {
      const results = await searchPublicProfiles(trimmed);
      setSearchResults(results.filter((p) => p.userId !== myProfile.userId));
    } catch (err) {
      setSearchError(getReadableErrorMessage(err, 'Search failed. Please try again.'));
    } finally {
      setSearching(false);
    }
  };

  const openDirectChat = (peer: PublicProfile | RecentDirectPeer) => {
    if ('wins' in peer) {
      setRecentPeers(saveRecentDirectPeer(peer));
    }
    setActivePeer({
      userId: peer.userId,
      username: peer.username,
      playerCode: peer.playerCode,
      region: peer.region,
      platform: peer.platform,
      division: peer.division,
    });
  };

  if (activePeer) {
    const dmChatId = getDirectChatId(myProfile.userId, activePeer.userId);
    return (
      <div className="fixed inset-0 z-50 bg-[#0A0D10]/90 backdrop-blur-sm flex items-center justify-center sm:p-4">
        <div className="w-full h-full sm:h-[86vh] sm:max-w-2xl sm:rounded-3xl bg-[#0A0D10] sm:border sm:border-white/[0.1] flex flex-col overflow-hidden">
          <header className="px-4 pt-safe pb-3 bg-[#12171D] border-b border-white/[0.08] flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActivePeer(null)}
              aria-label="Back to players"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/[0.06] text-[#F3F6F9] hover:bg-white/[0.12] transition shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <ClubCrest name={activePeer.username} division={activePeer.division} size="sm" />
            <div className="min-w-0 flex-1">
              <h2 className="text-[15px] font-bold text-[#F3F6F9] truncate">
                {activePeer.username}
              </h2>
              <p className="text-xs text-[#96A3B3] truncate">
                <span className="font-mono text-[#00E676]">{activePeer.playerCode}</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                {activePeer.region}
                <span className="mx-1.5" aria-hidden="true">·</span>
                {formatPlatformLabel(activePeer.platform)}
              </p>
            </div>
          </header>

          <div className="flex-1 min-h-0 flex flex-col">
            <ChatThread
              chatId={dmChatId}
              myProfile={myProfile}
              peerUid={activePeer.userId}
              peerName={activePeer.username}
              presets={DM_QUICK_PRESETS}
              onNotify={onNotify}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Search form */}
      <form onSubmit={(e) => void handleSearch(e)} className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6C7A8B] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={queryText}
            onChange={(e) => {
              setQueryText(e.target.value);
              if (!e.target.value.trim()) setSearchResults(null);
            }}
            placeholder="Search username or SHF-XXXXXX"
            className="w-full min-h-[48px] pl-11 pr-4 rounded-xl bg-[#12171D] border border-white/[0.1] text-sm text-[#F3F6F9] placeholder:text-[#6C7A8B] focus:outline-none focus:border-[#00E676] transition"
          />
        </div>
        <button
          type="submit"
          disabled={searching}
          className="min-h-[48px] px-5 rounded-xl bg-[#00E676] text-[#04140B] font-bold text-sm hover:bg-[#26EC8B] disabled:opacity-50 transition whitespace-nowrap shrink-0"
        >
          {searching ? '...' : 'Search'}
        </button>
      </form>

      {searchError && (
        <div className="rounded-xl bg-red-500/12 border border-red-500/30 px-4 py-3 text-xs text-red-200">
          {searchError}
        </div>
      )}

      {/* Search results */}
      {searchResults !== null && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#F3F6F9]">
              Search Results ({searchResults.length})
            </h3>
            <button
              type="button"
              onClick={() => {
                setQueryText('');
                setSearchResults(null);
              }}
              className="text-xs font-semibold text-[#00E676] hover:underline"
            >
              Clear
            </button>
          </div>
          {searchResults.length === 0 ? (
            <div className="rounded-2xl bg-[#12171D] border border-white/[0.08] p-6 text-center text-sm text-[#96A3B3]">
              No player matched &ldquo;{queryText.trim()}&rdquo;. Check capitalization or full SHF code.
            </div>
          ) : (
            <div className="space-y-2.5">
              {searchResults.map((player) => (
                <PlayerRow
                  key={player.userId}
                  player={player}
                  onChat={() => openDirectChat(player)}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Recent DMs */}
      {recentPeers.length > 0 && searchResults === null && (
        <section>
          <h3 className="text-sm font-bold text-[#F3F6F9] mb-3">Recent Direct Chats</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {recentPeers.map((peer) => (
              <button
                key={peer.userId}
                type="button"
                onClick={() => openDirectChat(peer)}
                className="flex items-center gap-3 min-h-[60px] p-3.5 rounded-2xl bg-[#12171D] border border-white/[0.08] text-left hover:border-[#00E676]/45 transition"
              >
                <ClubCrest name={peer.username} division={peer.division} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#F3F6F9] truncate">{peer.username}</p>
                  <p className="text-xs font-mono text-[#00E676] truncate">{peer.playerCode}</p>
                </div>
                <MessageSquare className="w-4 h-4 text-[#96A3B3] shrink-0" />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Active online players */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-[#F3F6F9]">
            Online Now ({onlineOthers.length})
          </h3>
          <span className="text-xs text-[#6C7A8B]">Active past 7 min</span>
        </div>

        {onlineOthers.length === 0 ? (
          <div className="rounded-2xl bg-[#12171D] border border-white/[0.08] p-8 text-center">
            <p className="text-sm font-semibold text-[#F3F6F9]">No other players online yet</p>
            <p className="mt-1 text-xs text-[#96A3B3]">
              Search any friend by username or SHF-XXXXXX code above to start a direct chat.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {onlineOthers.map((player) => (
              <PlayerRow
                key={player.userId}
                player={player}
                onChat={() => openDirectChat(player)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

const PlayerRow: React.FC<{ player: PublicProfile; onChat: () => void }> = ({
  player,
  onChat,
}) => (
  <div className="flex items-center gap-3 p-4 rounded-2xl bg-[#12171D] border border-white/[0.08]">
    <ClubCrest name={player.username} division={player.division} size="md" />
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-2">
        <p className="text-[15px] font-bold text-[#F3F6F9] truncate">{player.username}</p>
        <span className="font-mono text-[11px] font-semibold text-[#00E676] shrink-0">
          {player.playerCode}
        </span>
      </div>
      <p className="mt-0.5 text-xs text-[#96A3B3] truncate">
        {player.region}
        <span className="mx-1.5" aria-hidden="true">·</span>
        Div {player.division}
        <span className="mx-1.5" aria-hidden="true">·</span>
        {formatPlatformLabel(player.platform)}
        <span className="mx-1.5" aria-hidden="true">·</span>
        <span className="font-mono tabular-nums">
          {player.wins}W-{player.draws}D-{player.losses}L
        </span>
      </p>
    </div>
    <button
      type="button"
      onClick={onChat}
      className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 rounded-xl bg-white/[0.06] text-xs font-semibold text-[#F3F6F9] hover:bg-[#00E676] hover:text-[#04140B] transition whitespace-nowrap shrink-0"
    >
      <MessageSquare className="w-3.5 h-3.5" />
      Chat
    </button>
  </div>
);
