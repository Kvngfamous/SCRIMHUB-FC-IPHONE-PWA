import React, { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { Swords, User as UserIcon, Users } from 'lucide-react';
import {
  HEARTBEAT_INTERVAL_MS,
  type CreateLobbyInput,
  type Lobby,
  type ProfileFormInput,
  type PublicProfile,
} from '@/src/types/scrimhub';
import {
  auth,
  getReadableErrorMessage,
  googleProvider,
  testConnection,
} from '@/src/lib/firebase';
import {
  closeLobby,
  createLobby,
  createOrSaveProfile,
  fetchMyProfile,
  joinLobbyTransaction,
  leaveLobbyAsGuest,
  sendPresenceHeartbeat,
  subscribeLobbies,
  subscribeOnlinePlayers,
} from '@/src/lib/firestore';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SignInScreen } from './components/SignInScreen';
import { ProfileForm } from './components/ProfileForm';
import { LobbiesTab } from './components/LobbiesTab';
import { PlayersTab } from './components/PlayersTab';
import { ProfileTab } from './components/ProfileTab';
import { ActiveMatchRoomModal } from './components/ActiveMatchRoomModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

type TabKey = 'lobbies' | 'players' | 'profile';

function ScrimHubApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [profileChecked, setProfileChecked] = useState(false);

  const [activeTab, setActiveTab] = useState<TabKey>('lobbies');
  const [lobbies, setLobbies] = useState<Lobby[]>([]);
  const [lobbiesLoading, setLobbiesLoading] = useState(true);
  const [onlinePlayers, setOnlinePlayers] = useState<PublicProfile[]>([]);
  const [activeLobbyId, setActiveLobbyId] = useState<string | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const prevHostedStatusRef = useRef<Map<string, string>>(new Map());

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const handleCopy = useCallback(
    (text: string, label: string) => {
      if (navigator.clipboard && window.isSecureContext) {
        void navigator.clipboard.writeText(text).then(
          () => showToast(label),
          () => showToast(`Copy: ${text}`)
        );
      } else {
        try {
          const el = document.createElement('textarea');
          el.value = text;
          el.style.position = 'fixed';
          el.style.opacity = '0';
          document.body.appendChild(el);
          el.select();
          document.execCommand('copy');
          document.body.removeChild(el);
          showToast(label);
        } catch {
          showToast(`Code: ${text}`);
        }
      }
    },
    [showToast]
  );

  // Startup Firestore connectivity test
  useEffect(() => {
    void testConnection();
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setProfile(null);
        setProfileChecked(false);
        setLobbies([]);
        setOnlinePlayers([]);
        setActiveLobbyId(null);
      }
    });
    return unsub;
  }, []);

  // Fetch player's public_profile on sign-in
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setProfileChecked(false);

    fetchMyProfile(user.uid)
      .then((found) => {
        if (cancelled) return;
        setProfile(found);
        setProfileChecked(true);
      })
      .catch((err) => {
        if (cancelled) return;
        showToast(getReadableErrorMessage(err, 'Could not load profile.'));
        setProfileChecked(true);
      });

    return () => {
      cancelled = true;
    };
  }, [user, showToast]);

  // Lightweight 3-minute visibility-aware heartbeat updating only { updatedAt }
  const uid = profile?.userId;
  useEffect(() => {
    if (!uid) return;

    const pingPresence = () => {
      if (document.visibilityState === 'visible') {
        void sendPresenceHeartbeat(uid).catch(() => {
          // non-blocking heartbeat failure
        });
      }
    };

    // Immediate pulse when returning visible
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        pingPresence();
      }
    };

    pingPresence();
    const intervalId = window.setInterval(pingPresence, HEARTBEAT_INTERVAL_MS);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [uid]);

  // Stream live open/matched lobbies & online players
  useEffect(() => {
    if (!authReady || !uid) return;
    setLobbiesLoading(true);

    const unsubLobbies = subscribeLobbies(
      (nextLobbies) => {
        setLobbies(nextLobbies);
        setLobbiesLoading(false);

        // Auto-open Active Match Room for host when a guest transitions their lobby open -> matched
        const nextMap = new Map<string, string>();
        for (const lobby of nextLobbies) {
          if (lobby.hostId === uid) {
            nextMap.set(lobby.id, lobby.status);
            const prevStatus = prevHostedStatusRef.current.get(lobby.id);
            if (prevStatus === 'open' && lobby.status === 'matched' && lobby.guestId) {
              setActiveLobbyId(lobby.id);
              showToast(`${lobby.guestName || 'A challenger'} joined your scrim!`);
            }
          }
        }
        prevHostedStatusRef.current = nextMap;
      },
      (err) => {
        setLobbiesLoading(false);
        showToast(getReadableErrorMessage(err, 'Failed to sync live lobbies.'));
      }
    );

    const unsubPlayers = subscribeOnlinePlayers(
      (players) => {
        setOnlinePlayers(players);
      },
      () => {
        // non-fatal online counter error
      }
    );

    return () => {
      unsubLobbies();
      unsubPlayers();
    };
  }, [authReady, uid, showToast]);

  const activeLobby = activeLobbyId
    ? lobbies.find((l) => l.id === activeLobbyId) ?? null
    : null;

  const handleSignIn = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(getReadableErrorMessage(err, 'Google sign-in failed.'));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      showToast('Signed out');
    } catch (err) {
      showToast(getReadableErrorMessage(err, 'Could not sign out.'));
    }
  };

  const handleSaveProfile = async (input: ProfileFormInput) => {
    if (!user) return;
    try {
      const saved = await createOrSaveProfile(user.uid, input, profile);
      setProfile(saved);
      showToast(profile ? 'Profile updated' : 'Welcome to ScrimHub FC');
    } catch (err) {
      throw new Error(getReadableErrorMessage(err, 'Failed to save profile.'));
    }
  };

  const handleCreateLobby = async (input: CreateLobbyInput) => {
    if (!profile) return;
    try {
      const newLobbyId = await createLobby(profile, input);
      prevHostedStatusRef.current.set(newLobbyId, 'open');
      showToast('Scrim room published live');
    } catch (err) {
      throw new Error(getReadableErrorMessage(err, 'Could not create scrim room.'));
    }
  };

  const handleJoinLobby = async (lobby: Lobby) => {
    if (!profile) return;
    try {
      await joinLobbyTransaction(lobby.id, profile);
      setActiveLobbyId(lobby.id);
      showToast('Joined! Room code unlocked.');
    } catch (err) {
      showToast(getReadableErrorMessage(err, 'Could not join room.'));
    }
  };

  const handleCloseLobby = async (lobbyId: string) => {
    try {
      await closeLobby(lobbyId);
      if (activeLobbyId === lobbyId) setActiveLobbyId(null);
      showToast('Room closed');
    } catch (err) {
      showToast(getReadableErrorMessage(err, 'Could not close room.'));
    }
  };

  const handleLeaveLobby = async (lobbyId: string) => {
    if (!profile) return;
    try {
      await leaveLobbyAsGuest(lobbyId, profile.userId);
      if (activeLobbyId === lobbyId) setActiveLobbyId(null);
      showToast('Left scrim room');
    } catch (err) {
      showToast(getReadableErrorMessage(err, 'Could not leave room.'));
    }
  };

  // Loading auth gate
  if (!authReady || (user && !profileChecked)) {
    return (
      <div className="min-h-screen bg-[#0A0D10] flex flex-col items-center justify-center p-6">
        <span className="font-display text-3xl font-bold tracking-tight text-[#F3F6F9]">
          ScrimHub <span className="text-[#00E676]">FC</span>
        </span>
        <div className="mt-4 w-8 h-8 rounded-full border-2 border-white/15 border-t-[#00E676] animate-spin" />
      </div>
    );
  }

  // Signed-out hero screen
  if (!user) {
    return (
      <>
        <OfflineIndicator />
        <SignInScreen
          onSignIn={handleSignIn}
          loading={authLoading}
          error={authError}
        />
      </>
    );
  }

  // First-time onboarding
  if (!profile) {
    return (
      <div className="min-h-screen bg-[#0A0D10] text-[#F3F6F9] flex flex-col">
        <OfflineIndicator />
        <header className="px-5 pt-safe pb-3 flex items-center justify-between max-w-lg mx-auto w-full">
          <span className="font-display text-2xl font-bold tracking-tight">
            ScrimHub <span className="text-[#00E676]">FC</span>
          </span>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="text-xs font-semibold text-[#96A3B3] hover:text-[#F3F6F9] min-h-[40px] px-2"
          >
            Sign Out
          </button>
        </header>
        <main className="flex-1 w-full max-w-lg mx-auto px-5 py-4 pb-safe">
          <div className="rounded-3xl bg-[#12171D] border border-white/[0.08] p-5 sm:p-6">
            <ProfileForm
              uid={user.uid}
              heading="Set Up Player Card"
              subtitle="Create your verified profile to host scrims, join rooms, and chat across iPhone and Android."
              submitLabel="Create Player Card"
              onSubmit={handleSaveProfile}
            />
          </div>
        </main>
      </div>
    );
  }

  // Authenticated main hub
  return (
    <div className="min-h-screen bg-[#0A0D10] text-[#F3F6F9] flex flex-col">
      <OfflineIndicator />

      {/* Top compact sticky bar */}
      <header className="sticky top-0 z-30 bg-[#0A0D10]/90 backdrop-blur-md border-b border-white/[0.07] pt-safe">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-12 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('lobbies')}
            className="font-display text-2xl font-bold tracking-tight text-[#F3F6F9] whitespace-nowrap shrink-0"
          >
            ScrimHub <span className="text-[#00E676]">FC</span>
          </button>

          {/* Desktop single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold">
            {(
              [
                { id: 'lobbies', label: 'Lobbies' },
                { id: 'players', label: 'Players' },
                { id: 'profile', label: 'Profile' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`whitespace-nowrap shrink-0 transition-colors ${
                  activeTab === item.id
                    ? 'text-[#00E676]'
                    : 'text-[#96A3B3] hover:text-[#F3F6F9]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="compact" />
            <span className="hidden sm:inline font-mono text-xs text-[#96A3B3] whitespace-nowrap">
              {profile.playerCode}
            </span>
          </div>
        </div>
      </header>

      {/* Main scrollable content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-5 pb-safe-nav md:pb-10">
        {activeTab === 'lobbies' && (
          <LobbiesTab
            myProfile={profile}
            lobbies={lobbies}
            onlineCount={onlinePlayers.length}
            loading={lobbiesLoading}
            onCreateLobby={handleCreateLobby}
            onJoinLobby={handleJoinLobby}
            onCloseLobby={handleCloseLobby}
            onOpenMatchRoom={(lobby) => setActiveLobbyId(lobby.id)}
          />
        )}

        {activeTab === 'players' && (
          <PlayersTab
            myProfile={profile}
            onlinePlayers={onlinePlayers}
            onNotify={showToast}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileTab
            profile={profile}
            userEmail={user.email}
            onSaveProfile={handleSaveProfile}
            onSignOut={handleSignOut}
            onCopy={handleCopy}
          />
        )}
      </main>

      {/* Mobile fixed bottom thumb tab bar */}
      <nav
        aria-label="Primary navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#12171D]/92 backdrop-blur-md border-t border-white/[0.08] pb-safe"
      >
        <div className="grid grid-cols-3 h-14 max-w-lg mx-auto">
          {(
            [
              { id: 'lobbies', label: 'Lobbies', Icon: Swords },
              { id: 'players', label: 'Players', Icon: Users },
              { id: 'profile', label: 'Profile', Icon: UserIcon },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition ${
                  active ? 'text-[#00E676]' : 'text-[#6C7A8B]'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
                <span className="text-[11px] font-semibold tracking-tight">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Active Match Room Modal */}
      {activeLobby && (
        <ActiveMatchRoomModal
          lobby={activeLobby}
          myProfile={profile}
          onCloseView={() => setActiveLobbyId(null)}
          onCloseRoom={handleCloseLobby}
          onLeaveRoom={handleLeaveLobby}
          onCopy={handleCopy}
          onNotify={showToast}
        />
      )}

      {/* Subtle toast feedback */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-xl bg-[#181F27] border border-white/[0.12] text-xs font-semibold text-[#F3F6F9] shadow-xl whitespace-nowrap max-w-[90vw] truncate"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ScrimHubApp />
    </ErrorBoundary>
  );
}
