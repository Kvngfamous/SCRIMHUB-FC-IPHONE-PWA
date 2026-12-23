import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  MAX_CHAT_LENGTH,
  ONLINE_WINDOW_MS,
  type CreateLobbyInput,
  type Lobby,
  type ProfileFormInput,
  type PublicProfile,
  type RecentDirectPeer,
  type SharedChatMessage,
} from '@/src/types/scrimhub';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  generatePlayerCode,
  getSortedParticipantIds,
  sanitizeRoomCode,
  sanitizeUsername,
} from './codes';

const PROFILES_COLLECTION = 'public_profiles';
const LOBBIES_COLLECTION = 'lobbies';
const SHARED_CHATS_COLLECTION = 'shared_chats';
const RECENT_DMS_STORAGE_KEY = 'scrimhub_recent_dms_v1';

export function timestampToMillis(ts?: Timestamp | { toMillis?: () => number } | null): number | null {
  if (!ts) return null;
  if (typeof ts.toMillis === 'function') {
    return ts.toMillis();
  }
  return null;
}

export async function fetchMyProfile(uid: string): Promise<PublicProfile | null> {
  const path = `${PROFILES_COLLECTION}/${uid}`;
  try {
    const snap = await getDoc(doc(db, PROFILES_COLLECTION, uid));
    if (!snap.exists()) return null;
    return snap.data() as PublicProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createOrSaveProfile(
  uid: string,
  form: ProfileFormInput,
  existing: PublicProfile | null
): Promise<PublicProfile> {
  const path = `${PROFILES_COLLECTION}/${uid}`;
  const cleanName = sanitizeUsername(form.username);
  if (cleanName.length < 1 || cleanName.length > 30) {
    throw new Error('Username must be between 1 and 30 characters.');
  }

  const division = Math.min(10, Math.max(1, Math.round(form.division)));
  const playerCode = existing?.playerCode || generatePlayerCode(uid);

  const payload = {
    userId: uid,
    username: cleanName,
    usernameLower: cleanName.toLowerCase(),
    playerCode,
    platform: form.platform,
    region: form.region,
    division,
    playstyle: form.playstyle,
    cleanRating: existing?.cleanRating ?? 100,
    avgPingBars: existing?.avgPingBars ?? 4.0,
    reliabilityScore: existing?.reliabilityScore ?? 100,
    wins: existing?.wins ?? 0,
    draws: existing?.draws ?? 0,
    losses: existing?.losses ?? 0,
    verifiedMatches: existing?.verifiedMatches ?? 0,
    updatedAt: serverTimestamp(),
  };

  try {
    if (existing) {
      await updateDoc(doc(db, PROFILES_COLLECTION, uid), {
        username: payload.username,
        usernameLower: payload.usernameLower,
        platform: payload.platform,
        region: payload.region,
        division: payload.division,
        playstyle: payload.playstyle,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, PROFILES_COLLECTION, uid), payload);
    }
    return {
      ...payload,
      updatedAt: Timestamp.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function sendPresenceHeartbeat(uid: string): Promise<void> {
  const path = `${PROFILES_COLLECTION}/${uid}`;
  try {
    await updateDoc(doc(db, PROFILES_COLLECTION, uid), {
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeOnlinePlayers(
  onData: (players: PublicProfile[]) => void,
  onError: (error: unknown) => void
): Unsubscribe {
  const cutoff = Timestamp.fromMillis(Date.now() - ONLINE_WINDOW_MS);
  const q = query(
    collection(db, PROFILES_COLLECTION),
    where('updatedAt', '>=', cutoff),
    limit(250)
  );

  return onSnapshot(
    q,
    (snap) => {
      const players = snap.docs.map((d) => d.data() as PublicProfile);
      players.sort((a, b) => (timestampToMillis(b.updatedAt) ?? 0) - (timestampToMillis(a.updatedAt) ?? 0));
      onData(players);
    },
    (error) => {
      console.error('Online players listener error:', error);
      onError(error);
    }
  );
}

export async function searchPublicProfiles(rawQuery: string): Promise<PublicProfile[]> {
  const trimmed = rawQuery.trim();
  if (!trimmed) return [];

  const upper = trimmed.toUpperCase();
  const lower = trimmed.toLowerCase();
  const isCodeSearch = upper.startsWith('SHF-');

  try {
    let q;
    if (isCodeSearch) {
      q = query(
        collection(db, PROFILES_COLLECTION),
        where('playerCode', '==', upper),
        limit(20)
      );
    } else {
      q = query(
        collection(db, PROFILES_COLLECTION),
        where('usernameLower', '>=', lower),
        where('usernameLower', '<=', `${lower}\uf8ff`),
        limit(30)
      );
    }

    const snap = await getDocs(q);
    const results = snap.docs.map((d) => d.data() as PublicProfile);
    results.sort((a, b) => (timestampToMillis(b.updatedAt) ?? 0) - (timestampToMillis(a.updatedAt) ?? 0));
    return results;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, PROFILES_COLLECTION);
  }
}

export function subscribeLobbies(
  onData: (lobbies: Lobby[]) => void,
  onError: (error: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, LOBBIES_COLLECTION),
    where('status', 'in', ['open', 'matched']),
    limit(120)
  );

  return onSnapshot(
    q,
    (snap) => {
      const lobbies = snap.docs.map((d) => ({
        ...(d.data() as Omit<Lobby, 'id'>),
        id: d.id,
      }));
      lobbies.sort((a, b) => (timestampToMillis(b.createdAt) ?? 0) - (timestampToMillis(a.createdAt) ?? 0));
      onData(lobbies);
    },
    (error) => {
      console.error('Lobbies listener error:', error);
      onError(error);
    }
  );
}

export async function createLobby(
  profile: PublicProfile,
  input: CreateLobbyInput
): Promise<string> {
  const roomCode = sanitizeRoomCode(input.roomCode);
  if (!roomCode) {
    throw new Error('Enter your eFootball Friend Match room code.');
  }

  try {
    const docRef = await addDoc(collection(db, LOBBIES_COLLECTION), {
      hostId: profile.userId,
      hostName: profile.username,
      hostDivision: profile.division,
      hostRegion: profile.region,
      hostPlatform: profile.platform,
      hostPlaystyle: profile.playstyle,
      hostCleanRating: profile.cleanRating,
      hostReliability: profile.reliabilityScore,
      hostAvgPingBars: profile.avgPingBars,
      hostPlayerCode: profile.playerCode,
      roomCode,
      format: input.format,
      isRankedLadder: input.isRankedLadder,
      rules: input.rules.slice(0, 8),
      minCleanRating: Math.min(100, Math.max(0, Math.round(input.minCleanRating))),
      status: 'open',
      guestId: null,
      guestName: null,
      matchId: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, LOBBIES_COLLECTION);
  }
}

export async function joinLobbyTransaction(
  lobbyId: string,
  profile: PublicProfile
): Promise<void> {
  const lobbyRef = doc(db, LOBBIES_COLLECTION, lobbyId);
  const path = `${LOBBIES_COLLECTION}/${lobbyId}`;

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(lobbyRef);
      if (!snap.exists()) {
        throw new Error('This scrim room is no longer available.');
      }
      const data = snap.data() as Omit<Lobby, 'id'>;
      if (data.status !== 'open') {
        throw new Error('Another player just joined this room.');
      }
      if (data.hostId === profile.userId) {
        throw new Error('You cannot join your own scrim room.');
      }
      if (profile.cleanRating < (data.minCleanRating ?? 0)) {
        throw new Error(`Requires a Clean Rating of ${data.minCleanRating}+ to join.`);
      }
      tx.update(lobbyRef, {
        status: 'matched',
        guestId: profile.userId,
        guestName: profile.username,
        matchId: lobbyId,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('no longer available') ||
        error.message.includes('Another player') ||
        error.message.includes('own scrim') ||
        error.message.includes('Clean Rating'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function closeLobby(lobbyId: string): Promise<void> {
  const path = `${LOBBIES_COLLECTION}/${lobbyId}`;
  try {
    await updateDoc(doc(db, LOBBIES_COLLECTION, lobbyId), {
      status: 'closed',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function leaveLobbyAsGuest(lobbyId: string, myUid: string): Promise<void> {
  const lobbyRef = doc(db, LOBBIES_COLLECTION, lobbyId);
  const path = `${LOBBIES_COLLECTION}/${lobbyId}`;
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(lobbyRef);
      if (!snap.exists()) return;
      const data = snap.data() as Omit<Lobby, 'id'>;
      if (data.status === 'matched' && data.guestId === myUid) {
        tx.update(lobbyRef, {
          status: 'open',
          guestId: null,
          guestName: null,
          matchId: null,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeChatMessages(
  chatId: string,
  myUid: string,
  onData: (messages: SharedChatMessage[]) => void,
  onError: (error: unknown) => void
): Unsubscribe {
  const messagesRef = collection(db, SHARED_CHATS_COLLECTION, chatId, 'messages');
  const q = query(
    messagesRef,
    where('participantIds', 'array-contains', myUid),
    limit(200)
  );

  return onSnapshot(
    q,
    (snap) => {
      const messages = snap.docs.map((d) => ({
        ...(d.data() as Omit<SharedChatMessage, 'id'>),
        id: d.id,
      }));
      messages.sort((a, b) => (timestampToMillis(a.createdAt) ?? Date.now()) - (timestampToMillis(b.createdAt) ?? Date.now()));
      onData(messages);
    },
    (error) => {
      console.error('Chat listener error:', error);
      onError(error);
    }
  );
}

export async function sendChatMessage(params: {
  chatId: string;
  myProfile: PublicProfile;
  peerUid: string;
  text: string;
  isPreset?: boolean;
}): Promise<void> {
  const trimmed = params.text.trim().slice(0, MAX_CHAT_LENGTH);
  if (!trimmed) return;

  const participantIds = getSortedParticipantIds(params.myProfile.userId, params.peerUid);
  const path = `${SHARED_CHATS_COLLECTION}/${params.chatId}/messages`;

  try {
    await addDoc(collection(db, SHARED_CHATS_COLLECTION, params.chatId, 'messages'), {
      chatId: params.chatId,
      participantIds,
      senderId: params.myProfile.userId,
      senderName: params.myProfile.username,
      text: trimmed,
      isPreset: Boolean(params.isPreset),
      reported: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function reportChatMessage(chatId: string, messageId: string): Promise<void> {
  const path = `${SHARED_CHATS_COLLECTION}/${chatId}/messages/${messageId}`;
  try {
    await updateDoc(doc(db, SHARED_CHATS_COLLECTION, chatId, 'messages', messageId), {
      reported: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function loadRecentDirectPeers(): RecentDirectPeer[] {
  try {
    const raw = window.localStorage.getItem(RECENT_DMS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
  } catch {
    return [];
  }
}

export function saveRecentDirectPeer(profile: PublicProfile): RecentDirectPeer[] {
  const nextItem: RecentDirectPeer = {
    userId: profile.userId,
    username: profile.username,
    playerCode: profile.playerCode,
    region: profile.region,
    platform: profile.platform,
    division: profile.division,
    lastOpenedAt: Date.now(),
  };
  const current = loadRecentDirectPeers().filter((p) => p.userId !== profile.userId);
  const updated = [nextItem, ...current].slice(0, 12);
  try {
    window.localStorage.setItem(RECENT_DMS_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota errors
  }
  return updated;
}
