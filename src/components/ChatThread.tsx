import React, { useEffect, useRef, useState } from 'react';
import { Flag, Send } from 'lucide-react';
import {
  MAX_CHAT_LENGTH,
  type PublicProfile,
  type SharedChatMessage,
} from '@/src/types/scrimhub';
import {
  reportChatMessage,
  sendChatMessage,
  subscribeChatMessages,
  timestampToMillis,
} from '@/src/lib/firestore';
import { formatChatTime } from '@/src/lib/codes';
import { getReadableErrorMessage } from '@/src/lib/firebase';

interface ChatThreadProps {
  chatId: string;
  myProfile: PublicProfile;
  peerUid: string;
  peerName: string;
  presets: readonly string[];
  onNotify?: (msg: string) => void;
}

export const ChatThread: React.FC<ChatThreadProps> = ({
  chatId,
  myProfile,
  peerUid,
  peerName,
  presets,
  onNotify,
}) => {
  const [messages, setMessages] = useState<SharedChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reportingId, setReportingId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const unsub = subscribeChatMessages(
      chatId,
      myProfile.userId,
      (nextMessages) => {
        setMessages(nextMessages);
        setLoading(false);
      },
      (err) => {
        setError(getReadableErrorMessage(err, 'Could not load chat messages.'));
        setLoading(false);
      }
    );
    return unsub;
  }, [chatId, myProfile.userId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (text: string, isPreset: boolean) => {
    const cleaned = text.trim().slice(0, MAX_CHAT_LENGTH);
    if (!cleaned || sending) return;

    setSending(true);
    setError(null);
    try {
      await sendChatMessage({
        chatId,
        myProfile,
        peerUid,
        text: cleaned,
        isPreset,
      });
      if (!isPreset) setDraft('');
    } catch (err) {
      setError(getReadableErrorMessage(err, 'Failed to send message.'));
    } finally {
      setSending(false);
    }
  };

  const handleReport = async (messageId: string) => {
    setReportingId(messageId);
    try {
      await reportChatMessage(chatId, messageId);
      onNotify?.('Message flagged for review');
    } catch (err) {
      setError(getReadableErrorMessage(err, 'Could not report message.'));
    } finally {
      setReportingId(null);
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Message stream */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 min-h-[200px]">
        {loading ? (
          <p className="text-center text-xs text-[#6C7A8B] py-8">Loading live chat...</p>
        ) : messages.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-sm font-semibold text-[#C8D2DE]">
              Start the chat with {peerName}
            </p>
            <p className="mt-1 text-xs text-[#6C7A8B]">
              Use a quick preset below or type a message.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = msg.senderId === myProfile.userId;
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed break-words ${
                    isMine
                      ? 'bg-[#00E676] text-[#04140B] font-medium rounded-br-sm'
                      : 'bg-[#181F27] text-[#F3F6F9] border border-white/[0.07] rounded-bl-sm'
                  }`}
                >
                  <p>{msg.text}</p>
                </div>

                <div className="mt-1 px-1 flex items-center gap-2 text-[11px] text-[#6C7A8B]">
                  <span>{isMine ? 'You' : msg.senderName}</span>
                  <span>{formatChatTime(timestampToMillis(msg.createdAt))}</span>
                  {msg.reported ? (
                    <span className="text-[#FFB300] font-semibold">Reported</span>
                  ) : !isMine ? (
                    <button
                      type="button"
                      disabled={reportingId === msg.id}
                      onClick={() => void handleReport(msg.id)}
                      className="inline-flex items-center gap-1 text-[#6C7A8B] hover:text-[#FFB300] transition"
                    >
                      <Flag className="w-3 h-3" />
                      Report
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {error && (
        <div className="mx-4 mb-2 rounded-xl bg-red-500/12 border border-red-500/30 px-3 py-2 text-xs text-red-200">
          {error}
        </div>
      )}

      {/* Quick presets */}
      <div className="px-4 py-2 border-t border-white/[0.06] flex items-center gap-2 overflow-x-auto no-scrollbar">
        {presets.map((preset) => (
          <button
            key={preset}
            type="button"
            disabled={sending}
            onClick={() => void handleSend(preset, true)}
            className="min-h-[36px] px-3 rounded-xl bg-[#181F27] border border-white/[0.08] text-xs font-medium text-[#C8D2DE] hover:border-[#00E676]/60 hover:text-[#F3F6F9] whitespace-nowrap shrink-0 transition"
          >
            {preset}
          </button>
        ))}
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend(draft, false);
        }}
        className="px-4 pt-2 pb-safe border-t border-white/[0.06] bg-[#12171D] flex items-center gap-2"
      >
        <input
          type="text"
          value={draft}
          maxLength={MAX_CHAT_LENGTH}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={`Message ${peerName}...`}
          className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#0A0D10] border border-white/[0.1] text-sm text-[#F3F6F9] placeholder:text-[#6C7A8B] focus:outline-none focus:border-[#00E676] transition"
        />
        <button
          type="submit"
          disabled={sending || !draft.trim()}
          aria-label="Send message"
          className="min-h-[46px] min-w-[46px] rounded-xl bg-[#00E676] text-[#04140B] flex items-center justify-center hover:bg-[#26EC8B] active:scale-[0.96] disabled:opacity-40 transition shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
