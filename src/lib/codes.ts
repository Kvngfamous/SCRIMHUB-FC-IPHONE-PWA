const PLAYER_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Deterministically generates "SHF-XXXXXX" from a Firebase UID using the
 * exact 32-character alphabet shared with the Android ScrimHub FC app.
 */
export function generatePlayerCode(uid: string): string {
  const safeUid = uid.trim();
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;

  for (let i = 0; i < safeUid.length; i += 1) {
    const ch = safeUid.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= ch + ((i + 1) * 31);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }

  let code = '';
  for (let i = 0; i < 6; i += 1) {
    const mixed = ((i % 2 === 0 ? h1 : h2) ^ (Math.imul(i + 1, 0x9e3779b1) >>> 0)) >>> 0;
    const idx = (mixed >>> (i * 4)) % PLAYER_CODE_ALPHABET.length;
    code += PLAYER_CODE_ALPHABET.charAt(idx);
    h1 = Math.imul(h1 ^ (h1 >>> 15), 0x2c1b3c6d) >>> 0;
    h2 = Math.imul(h2 ^ (h2 >>> 13), 0x297a2d39) >>> 0;
  }

  return `SHF-${code}`;
}

export function getSortedParticipantIds(uidA: string, uidB: string): [string, string] {
  return uidA < uidB ? [uidA, uidB] : [uidB, uidA];
}

export function getMatchChatId(lobbyId: string): string {
  return `m_${lobbyId}`;
}

export function getDirectChatId(uidA: string, uidB: string): string {
  const [first, second] = getSortedParticipantIds(uidA, uidB);
  return `dm_${first}_${second}`;
}

export function formatRelativeTime(ms?: number | null): string {
  if (!ms) return 'just now';
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 45) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export function formatChatTime(ms?: number | null): string {
  if (!ms) return '';
  return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatPlatformLabel(platform: string): string {
  switch (platform) {
    case 'mobile':
      return 'Mobile';
    case 'console':
      return 'Console';
    case 'pc':
      return 'PC';
    default:
      return platform;
  }
}

export function formatLobbyFormatLabel(format: string): string {
  return format === 'bo3' ? 'BO3' : '1 Match';
}

export function sanitizeUsername(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').slice(0, 30);
}

export function sanitizeRoomCode(raw: string): string {
  return raw.trim().toUpperCase().slice(0, 24);
}
