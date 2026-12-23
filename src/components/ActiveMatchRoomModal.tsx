import React, { useState } from 'react';
import { Check, Copy, LogOut, X } from 'lucide-react';
import {
  MATCH_QUICK_PRESETS,
  type Lobby,
  type PublicProfile,
} from '@/src/types/scrimhub';
import {
  formatLobbyFormatLabel,
  formatPlatformLabel,
  getMatchChatId,
} from '@/src/lib/codes';
import { ChatThread } from './ChatThread';

interface ActiveMatchRoomModalProps {
  lobby: Lobby;
  myProfile: PublicProfile;
  onCloseView: () => void;
  onCloseRoom: (lobbyId: string) => Promise<void>;
  onLeaveRoom: (lobbyId: string) => Promise<void>;
  onCopy: (text: string, label: string) => void;
  onNotify: (msg: string) => void;
}

export const ActiveMatchRoomModal: React.FC<ActiveMatchRoomModalProps> = ({
  lobby,
  myProfile,
  onCloseView,
  onCloseRoom,
  onLeaveRoom,
  onCopy,
  onNotify,
}) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  const isHost = lobby.hostId === myProfile.userId;
  const isGuest = lobby.guestId === myProfile.userId;
  const canSeeRoomCode = isHost || (isGuest && lobby.status === 'matched');
  const peerUid = isHost ? lobby.guestId : lobby.hostId;
  const peerName = isHost ? lobby.guestName || 'Opponent' : lobby.hostName;
  const chatId = getMatchChatId(lobby.id);

  const handleCopyRoomCode = () => {
    onCopy(lobby.roomCode, 'eFootball room code copied');
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  const handlePrimaryExit = async () => {
    setActionBusy(true);
    try {
      if (isHost) {
        await onCloseRoom(lobby.id);
      } else {
        await onLeaveRoom(lobby.id);
      }
      onCloseView();
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0A0D10]/90 backdrop-blur-sm flex items-center justify-center sm:p-4">
      <div className="w-full h-full sm:h-[88vh] sm:max-w-2xl sm:rounded-3xl bg-[#0A0D10] sm:border sm:border-white/[0.1] flex flex-col overflow-hidden">
        {/* Header */}
        <header className="px-4 pt-safe pb-3 bg-[#12171D] border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#F3F6F9] truncate">
              {lobby.status === 'matched' ? `vs ${peerName}` : 'Waiting for Challenger'}
            </h2>
            <p className="text-xs text-[#96A3B3] truncate">
              {formatLobbyFormatLabel(lobby.format)}
              {lobby.isRankedLadder ? ' · Ranked Ladder' : ''}
              <span className="mx-1.5" aria-hidden="true">·</span>
              {lobby.hostRegion}
              <span className="mx-1.5" aria-hidden="true">·</span>
              {formatPlatformLabel(lobby.hostPlatform)}
            </p>
          </div>

          <button
            type="button"
            onClick={onCloseView}
            aria-label="Minimize match room"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/[0.06] text-[#F3F6F9] hover:bg-white/[0.12] transition shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Room Code Reveal Panel */}
        <div className="px-4 py-3.5 bg-[#12171D] border-b border-white/[0.08]">
          {canSeeRoomCode ? (
            <button
              type="button"
              onClick={handleCopyRoomCode}
              className="w-full min-h-[58px] px-4 rounded-2xl bg-[#0A0D10] border border-[#00E676]/45 flex items-center justify-between gap-3 hover:border-[#00E676] active:scale-[0.99] transition"
            >
              <div className="text-left">
                <p className="text-[11px] font-semibold text-[#96A3B3]">
                  eFootball Friend Match Code
                </p>
                <p className="font-mono text-2xl font-bold tracking-widest text-[#00E676]">
                  {lobby.roomCode}
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#F3F6F9]">
                {copiedCode ? (
                  <>
                    <Check className="w-4 h-4 text-[#00E676]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-[#00E676]" />
                    <span>Copy</span>
                  </>
                )}
              </div>
            </button>
          ) : (
            <div className="rounded-2xl bg-[#0A0D10] border border-white/[0.08] px-4 py-3 text-xs text-[#96A3B3]">
              Room code unlocks immediately once matched.
            </div>
          )}

          {lobby.rules && lobby.rules.length > 0 && (
            <p className="mt-2.5 text-xs text-[#96A3B3] truncate">
              Rules: {lobby.rules.join(' · ')}
            </p>
          )}
        </div>

        {/* Chat area */}
        <div className="flex-1 min-h-0 flex flex-col">
          {peerUid && lobby.status === 'matched' ? (
            <ChatThread
              chatId={chatId}
              myProfile={myProfile}
              peerUid={peerUid}
              peerName={peerName}
              presets={MATCH_QUICK_PRESETS}
              onNotify={onNotify}
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
              <p className="font-display text-2xl font-bold text-[#F3F6F9]">
                Room is live on Android &amp; iPhone
              </p>
              <p className="mt-2 text-sm text-[#96A3B3] max-w-xs leading-relaxed">
                This screen updates automatically with live 2-player chat the moment an opponent joins your scrim.
              </p>
            </div>
          )}
        </div>

        {/* Leave / Close footer */}
        <footer className="px-4 py-3 bg-[#12171D] border-t border-white/[0.08] flex items-center justify-between gap-3">
          <p className="text-xs text-[#96A3B3] truncate">
            {isHost ? 'Close room when finished.' : 'Leaving reopens this lobby.'}
          </p>
          <button
            type="button"
            disabled={actionBusy}
            onClick={() => void handlePrimaryExit()}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-xl bg-red-500/15 border border-red-500/35 text-xs font-bold text-red-200 hover:bg-red-500/25 disabled:opacity-50 transition whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            {actionBusy ? 'Working...' : isHost ? 'Close Room' : 'Leave Room'}
          </button>
        </footer>
      </div>
    </div>
  );
};
