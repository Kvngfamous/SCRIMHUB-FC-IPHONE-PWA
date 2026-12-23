import type { Timestamp } from 'firebase/firestore';

export type Platform = 'mobile' | 'console' | 'pc';

export type Region =
  | 'Abuja'
  | 'Lagos'
  | 'Port Harcourt'
  | 'South-South'
  | 'East (NG)'
  | 'Ghana'
  | 'London'
  | 'Other';

export type Playstyle =
  | 'Quick Counter'
  | 'Possession'
  | 'Long Ball Counter'
  | 'Out Wide'
  | 'Long Ball';

export type LobbyFormat = '1_match' | 'bo3';
export type LobbyStatus = 'open' | 'matched' | 'closed';

export const REGIONS: Region[] = [
  'Abuja',
  'Lagos',
  'Port Harcourt',
  'South-South',
  'East (NG)',
  'Ghana',
  'London',
  'Other',
];

export const PLATFORMS: { value: Platform; label: string }[] = [
  { value: 'mobile', label: 'Mobile' },
  { value: 'console', label: 'Console' },
  { value: 'pc', label: 'PC' },
];

export const PLAYSTYLES: Playstyle[] = [
  'Quick Counter',
  'Possession',
  'Long Ball Counter',
  'Out Wide',
  'Long Ball',
];

export const DIVISIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export const PRESET_RULES = [
  'PA1/PA2 Only',
  'No Smart Assist',
  'No Back-Passing',
  'Extra Time & Pens',
  'Standard Form',
  'No Celebrations',
] as const;

export const MATCH_QUICK_PRESETS = [
  'Ready — joining room now',
  'Room code is live',
  'Checking connection',
  'Switching kit',
  'GGs! Well played',
  'Rematch?',
] as const;

export const DM_QUICK_PRESETS = [
  'Down for a scrim?',
  'Hosting a BO3 room',
  'Send room code when ready',
  'GGs last game!',
] as const;

export const MAX_CHAT_LENGTH = 240;
export const HEARTBEAT_INTERVAL_MS = 3 * 60 * 1000;
export const ONLINE_WINDOW_MS = 7 * 60 * 1000;

export interface PublicProfile {
  userId: string;
  username: string;
  usernameLower: string;
  playerCode: string;
  platform: Platform;
  region: Region | string;
  division: number;
  playstyle: Playstyle | string;
  cleanRating: number;
  avgPingBars: number;
  reliabilityScore: number;
  wins: number;
  draws: number;
  losses: number;
  verifiedMatches: number;
  updatedAt?: Timestamp | null;
}

export interface Lobby {
  id: string;
  hostId: string;
  hostName: string;
  hostDivision: number;
  hostRegion: string;
  hostPlatform: Platform;
  hostPlaystyle: string;
  hostCleanRating: number;
  hostReliability: number;
  hostAvgPingBars: number;
  hostPlayerCode: string;
  roomCode: string;
  format: LobbyFormat;
  isRankedLadder: boolean;
  rules: string[];
  minCleanRating: number;
  status: LobbyStatus;
  guestId: string | null;
  guestName: string | null;
  matchId: string | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SharedChatMessage {
  id: string;
  chatId: string;
  participantIds: [string, string] | string[];
  senderId: string;
  senderName: string;
  text: string;
  isPreset: boolean;
  reported: boolean;
  createdAt?: Timestamp | null;
}

export interface ProfileFormInput {
  username: string;
  platform: Platform;
  region: Region;
  division: number;
  playstyle: Playstyle;
}

export interface CreateLobbyInput {
  roomCode: string;
  format: LobbyFormat;
  isRankedLadder: boolean;
  rules: string[];
  minCleanRating: number;
}

export interface RecentDirectPeer {
  userId: string;
  username: string;
  playerCode: string;
  region: string;
  platform: Platform;
  division: number;
  lastOpenedAt: number;
}
