export type AuthMode = 'none' | 'guest' | 'user';

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  createdAt: string;
  lastUsernameChangeAt?: string | null;
  favoriteClub?: string;
  favoriteClubKey?: string;
  favoritePlayer?: string;
  bio?: string;
  country?: string;
}

export interface AuthSession {
  mode: AuthMode;
  user: AuthUser | null;
}

interface StoredUserRecord extends AuthUser {
  salt: string;
  passwordHash: string;
}

const USERNAME_COOLDOWN_DAYS = 30;
const USERNAME_COOLDOWN_MS = USERNAME_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;

const USERS_KEY = 'goalline_auth_users_v1';
const USER_SESSION_KEY = 'goalline_auth_session_v1';
const GUEST_TAB_KEY = 'goalline_guest_tab_v1';

// Strictly in-memory store for guest progress/stats/history (resets on refresh or closing tab)
const guestMemoryStore = new Map<string, unknown>();

export function getGuestMemoryValue<T>(key: string): T | undefined {
  return guestMemoryStore.get(key) as T | undefined;
}

export function setGuestMemoryValue<T>(key: string, value: T): void {
  guestMemoryStore.set(key, value);
}

export function clearGuestMemoryStore(): void {
  guestMemoryStore.clear();
  try {
    if (typeof sessionStorage !== 'undefined') {
      for (let i = sessionStorage.length - 1; i >= 0; i--) {
        const key = sessionStorage.key(i);
        if (key && key.startsWith('goalline_guest_seen_ids_v1_')) {
          sessionStorage.removeItem(key);
        }
      }
    }
  } catch {
    // ignore sessionStorage access errors
  }
}

function generateSalt(): string {
  try {
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      return Array.from(bytes)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // fallback below
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 14)}`;
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const input = `${salt}:${password}`;
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const encoded = new TextEncoder().encode(input);
      const digest = await crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // fallback below
  }
  // Pure JS deterministic fallback hash if subtle crypto is unavailable
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + (i << 3);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

function readStoredUsers(): StoredUserRecord[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (u): u is StoredUserRecord =>
        Boolean(u && typeof u.id === 'string' && typeof u.email === 'string' && typeof u.username === 'string'),
    );
  } catch {
    return [];
  }
}

function writeStoredUsers(users: StoredUserRecord[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch {
    // ignore storage quota errors
  }
}

function toPublicUser(record: StoredUserRecord): AuthUser {
  return {
    id: record.id,
    username: record.username,
    email: record.email,
    createdAt: record.createdAt,
    lastUsernameChangeAt: record.lastUsernameChangeAt ?? null,
    favoriteClub: record.favoriteClub ?? '',
    favoriteClubKey: record.favoriteClubKey ?? '',
    favoritePlayer: record.favoritePlayer ?? '',
    bio: record.bio ?? '',
    country: record.country ?? '',
  };
}

export function getInitialAuthSession(): AuthSession {
  if (typeof localStorage !== 'undefined') {
    try {
      const rawSession = localStorage.getItem(USER_SESSION_KEY);
      if (rawSession) {
        const parsed = JSON.parse(rawSession) as { userId?: string };
        if (parsed?.userId) {
          const found = readStoredUsers().find((u) => u.id === parsed.userId);
          if (found) {
            return { mode: 'user', user: toPublicUser(found) };
          }
        }
      }
    } catch {
      // ignore invalid session payload
    }
  }

  if (typeof sessionStorage !== 'undefined') {
    try {
      if (sessionStorage.getItem(GUEST_TAB_KEY) === '1') {
        return { mode: 'guest', user: null };
      }
    } catch {
      // ignore
    }
  }

  return { mode: 'none', user: null };
}

export function getActiveUserId(): string | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const rawSession = localStorage.getItem(USER_SESSION_KEY);
    if (!rawSession) return null;
    const parsed = JSON.parse(rawSession) as { userId?: string };
    if (!parsed?.userId) return null;
    const found = readStoredUsers().some((u) => u.id === parsed.userId);
    return found ? parsed.userId : null;
  } catch {
    return null;
  }
}

export function isGuestOrUnauthenticated(): boolean {
  return getActiveUserId() === null;
}

export function getUserStoragePrefix(): string {
  const userId = getActiveUserId();
  return userId ? `goalline_u_${userId}_` : 'goalline_';
}

export async function signUpWithProfile(params: {
  username: string;
  email: string;
  password: string;
}): Promise<{ ok: true; session: AuthSession } | { ok: false; error: string }> {
  const cleanUsername = params.username.trim();
  const cleanEmail = params.email.trim().toLowerCase();
  const password = params.password;

  if (cleanUsername.length < 2 || cleanUsername.length > 24) {
    return { ok: false, error: 'Username must be between 2 and 24 characters.' };
  }
  if (!/^[a-zA-Z0-9_.\- ]+$/.test(cleanUsername)) {
    return { ok: false, error: 'Username can only contain letters, numbers, spaces, dots, or underscores.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }

  const users = readStoredUsers();
  const emailExists = users.some((u) => u.email.toLowerCase() === cleanEmail);
  if (emailExists) {
    return { ok: false, error: 'An account with this email already exists. Try logging in instead.' };
  }
  const usernameExists = users.some(
    (u) => u.username.toLowerCase() === cleanUsername.toLowerCase(),
  );
  if (usernameExists) {
    return { ok: false, error: 'That username is already taken. Please pick another.' };
  }

  const salt = generateSalt();
  const passwordHash = await hashPassword(password, salt);
  const newUser: StoredUserRecord = {
    id: `usr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    username: cleanUsername,
    email: cleanEmail,
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  writeStoredUsers([...users, newUser]);

  try {
    localStorage.setItem(USER_SESSION_KEY, JSON.stringify({ userId: newUser.id }));
    sessionStorage.removeItem(GUEST_TAB_KEY);
  } catch {
    // ignore
  }
  clearGuestMemoryStore();

  return {
    ok: true,
    session: { mode: 'user', user: toPublicUser(newUser) },
  };
}

export async function logInWithCredentials(params: {
  identifier: string;
  password: string;
}): Promise<{ ok: true; session: AuthSession } | { ok: false; error: string }> {
  const cleanIdentifier = params.identifier.trim().toLowerCase();
  const password = params.password;

  if (!cleanIdentifier) {
    return { ok: false, error: 'Enter your email address or username.' };
  }
  if (!password) {
    return { ok: false, error: 'Enter your password.' };
  }

  const users = readStoredUsers();
  const matched = users.find(
    (u) =>
      u.email.toLowerCase() === cleanIdentifier ||
      u.username.toLowerCase() === cleanIdentifier,
  );
  if (!matched) {
    return { ok: false, error: 'No account matched that email or username.' };
  }

  const computedHash = await hashPassword(password, matched.salt);
  if (computedHash !== matched.passwordHash) {
    return { ok: false, error: 'Incorrect password. Please try again.' };
  }

  try {
    localStorage.setItem(USER_SESSION_KEY, JSON.stringify({ userId: matched.id }));
    sessionStorage.removeItem(GUEST_TAB_KEY);
  } catch {
    // ignore
  }
  clearGuestMemoryStore();

  return {
    ok: true,
    session: { mode: 'user', user: toPublicUser(matched) },
  };
}

export function enterGuestSession(): AuthSession {
  try {
    localStorage.removeItem(USER_SESSION_KEY);
    sessionStorage.setItem(GUEST_TAB_KEY, '1');
  } catch {
    // ignore
  }
  return { mode: 'guest', user: null };
}

export function logOutSession(): AuthSession {
  try {
    localStorage.removeItem(USER_SESSION_KEY);
    sessionStorage.removeItem(GUEST_TAB_KEY);
  } catch {
    // ignore
  }
  clearGuestMemoryStore();
  return { mode: 'none', user: null };
}

export function findLocalAccount(
  identifier: string,
): { found: true; username: string } | { found: false } {
  const cleanIdentifier = identifier.trim().toLowerCase();
  if (!cleanIdentifier) {
    return { found: false };
  }
  const users = readStoredUsers();
  const matched = users.find(
    (u) =>
      u.email.toLowerCase() === cleanIdentifier ||
      u.username.toLowerCase() === cleanIdentifier,
  );
  if (!matched) {
    return { found: false };
  }
  return { found: true, username: matched.username };
}

export async function resetLocalAccountPassword(params: {
  identifier: string;
  newPassword: string;
}): Promise<{ ok: true; username: string } | { ok: false; error: string }> {
  const cleanIdentifier = params.identifier.trim().toLowerCase();
  const newPassword = params.newPassword;

  if (!cleanIdentifier) {
    return { ok: false, error: 'Enter your email address or username.' };
  }
  if (newPassword.length < 6) {
    return { ok: false, error: 'New password must be at least 6 characters.' };
  }

  const users = readStoredUsers();
  const matchIndex = users.findIndex(
    (u) =>
      u.email.toLowerCase() === cleanIdentifier ||
      u.username.toLowerCase() === cleanIdentifier,
  );
  if (matchIndex === -1) {
    return {
      ok: false,
      error: 'No local account matched that email or username in this browser.',
    };
  }

  const salt = generateSalt();
  const passwordHash = await hashPassword(newPassword, salt);
  const updatedUsers = [...users];
  updatedUsers[matchIndex] = {
    ...updatedUsers[matchIndex],
    salt,
    passwordHash,
  };
  writeStoredUsers(updatedUsers);

  return { ok: true, username: updatedUsers[matchIndex].username };
}

export interface UsernameCooldownStatus {
  canChange: boolean;
  daysRemaining: number;
  nextChangeDate: string | null;
}

export function getUsernameCooldownStatus(
  user: AuthUser | null | undefined,
  nowMs: number = Date.now(),
): UsernameCooldownStatus {
  const raw = user?.lastUsernameChangeAt;
  if (!raw) {
    return { canChange: true, daysRemaining: 0, nextChangeDate: null };
  }
  const lastMs = Date.parse(raw);
  if (!Number.isFinite(lastMs) || lastMs <= 0) {
    return { canChange: true, daysRemaining: 0, nextChangeDate: null };
  }
  const elapsed = nowMs - lastMs;
  if (elapsed >= USERNAME_COOLDOWN_MS) {
    return { canChange: true, daysRemaining: 0, nextChangeDate: null };
  }
  const remainingMs = USERNAME_COOLDOWN_MS - elapsed;
  const daysRemaining = Math.max(1, Math.ceil(remainingMs / (24 * 60 * 60 * 1000)));
  const nextChangeDate = new Date(lastMs + USERNAME_COOLDOWN_MS).toISOString();
  return { canChange: false, daysRemaining, nextChangeDate };
}

export function updateUserUsername(params: {
  userId: string;
  nextUsername: string;
}): { ok: true; session: AuthSession } | { ok: false; error: string } {
  const cleanUsername = params.nextUsername.trim();
  if (cleanUsername.length < 2 || cleanUsername.length > 24) {
    return { ok: false, error: 'Username must be between 2 and 24 characters.' };
  }
  if (!/^[a-zA-Z0-9_.\- ]+$/.test(cleanUsername)) {
    return {
      ok: false,
      error: 'Username can only contain letters, numbers, spaces, dots, dashes, or underscores.',
    };
  }

  const users = readStoredUsers();
  const idx = users.findIndex((u) => u.id === params.userId);
  if (idx === -1) {
    return { ok: false, error: 'Account not found in this browser.' };
  }

  const currentUser = users[idx];
  const cooldown = getUsernameCooldownStatus(currentUser);
  if (!cooldown.canChange) {
    const unit = cooldown.daysRemaining === 1 ? 'day' : 'days';
    return {
      ok: false,
      error: `You can change your username again in ${cooldown.daysRemaining} ${unit}.`,
    };
  }

  if (cleanUsername === currentUser.username) {
    return { ok: false, error: 'Enter a different username to save changes.' };
  }

  const takenByOther = users.some(
    (u) => u.id !== params.userId && u.username.toLowerCase() === cleanUsername.toLowerCase(),
  );
  if (takenByOther) {
    return { ok: false, error: 'That username is already taken. Please pick another.' };
  }

  const updatedRecord: StoredUserRecord = {
    ...currentUser,
    username: cleanUsername,
    lastUsernameChangeAt: new Date().toISOString(),
  };

  const nextUsers = [...users];
  nextUsers[idx] = updatedRecord;
  writeStoredUsers(nextUsers);

  return {
    ok: true,
    session: { mode: 'user', user: toPublicUser(updatedRecord) },
  };
}

export function updateUserProfileDetails(params: {
  userId: string;
  favoriteClub?: string;
  favoriteClubKey?: string;
  favoritePlayer?: string;
  bio?: string;
  country?: string;
}): { ok: true; session: AuthSession } | { ok: false; error: string } {
  const users = readStoredUsers();
  const idx = users.findIndex((u) => u.id === params.userId);
  if (idx === -1) {
    return { ok: false, error: 'Account not found in this browser.' };
  }

  const sanitizeText = (value: string | undefined, maxLen: number): string =>
    (value ?? '').replace(/\s+/g, ' ').trim().slice(0, maxLen);

  const currentUser = users[idx];
  const updatedRecord: StoredUserRecord = {
    ...currentUser,
    favoriteClub:
      params.favoriteClub !== undefined
        ? sanitizeText(params.favoriteClub, 60)
        : currentUser.favoriteClub ?? '',
    favoriteClubKey:
      params.favoriteClubKey !== undefined
        ? sanitizeText(params.favoriteClubKey, 60)
        : currentUser.favoriteClubKey ?? '',
    favoritePlayer:
      params.favoritePlayer !== undefined
        ? sanitizeText(params.favoritePlayer, 60)
        : currentUser.favoritePlayer ?? '',
    bio:
      params.bio !== undefined
        ? params.bio.replace(/\r?\n/g, ' ').trim().slice(0, 160)
        : currentUser.bio ?? '',
    country:
      params.country !== undefined
        ? sanitizeText(params.country, 56)
        : currentUser.country ?? '',
  };

  const nextUsers = [...users];
  nextUsers[idx] = updatedRecord;
  writeStoredUsers(nextUsers);

  return {
    ok: true,
    session: { mode: 'user', user: toPublicUser(updatedRecord) },
  };
}
