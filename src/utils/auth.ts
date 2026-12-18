import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js';
import { getClubLogoMeta } from '../data/clubLogos';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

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
  totalXp: number;
}

export interface AuthSession {
  mode: AuthMode;
  user: AuthUser | null;
}

export interface PublicPlayerProfile {
  id: string;
  username: string;
  favoriteClub: string;
  favoriteClubKey: string;
  favoritePlayer: string;
  bio: string;
  totalXp: number;
}

interface SupabaseProfileRow {
  id: string;
  username: string | null;
  favorite_club?: string | null;
  favorite_player?: string | null;
  bio?: string | null;
  total_xp?: number | null;
  last_username_change_at?: string | null;
}

const USERNAME_COOLDOWN_DAYS = 30;
const USERNAME_COOLDOWN_MS = USERNAME_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;
const GUEST_TAB_KEY = 'goalline_guest_tab_v1';

const PROFILE_SELECT_FIELDS =
  'id, username, favorite_club, favorite_player, bio, total_xp, last_username_change_at';
const PUBLIC_SEARCH_SELECT_FIELDS =
  'id, username, favorite_club, favorite_player, bio, total_xp';

// Synchronous user ID cache kept aligned with active Supabase session for storage scoping
let activeAuthUserId: string | null = null;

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

function setActiveAuthUserId(userId: string | null): void {
  activeAuthUserId = userId;
}

function deriveClubKey(clubName: string): string {
  const clean = clubName.trim();
  if (!clean) return '';
  return getClubLogoMeta(clean.toLowerCase().replace(/\s+/g, '-'), clean).key;
}

function mapProfileRowToAuthUser(
  supabaseUser: User,
  row: SupabaseProfileRow | null,
  fallbackUsername?: string,
): AuthUser {
  const metaUsername =
    typeof supabaseUser.user_metadata?.username === 'string'
      ? supabaseUser.user_metadata.username.trim()
      : '';
  const emailPrefix = supabaseUser.email?.split('@')[0]?.trim() || 'Player';
  const username =
    row?.username?.trim() ||
    fallbackUsername?.trim() ||
    metaUsername ||
    emailPrefix;

  const favoriteClub = (row?.favorite_club ?? '').trim();
  const favoriteClubKey = favoriteClub ? deriveClubKey(favoriteClub) : '';
  const favoritePlayer = (row?.favorite_player ?? '').trim();
  const bio = (row?.bio ?? '').trim();
  const totalXp =
    typeof row?.total_xp === 'number' && Number.isFinite(row.total_xp)
      ? Math.max(0, Math.round(row.total_xp))
      : 0;
  const country =
    typeof supabaseUser.user_metadata?.country === 'string'
      ? supabaseUser.user_metadata.country.trim()
      : '';

  return {
    id: supabaseUser.id,
    username,
    email: supabaseUser.email ?? '',
    createdAt: supabaseUser.created_at ?? new Date().toISOString(),
    lastUsernameChangeAt: row?.last_username_change_at ?? null,
    favoriteClub,
    favoriteClubKey,
    favoritePlayer,
    bio,
    country,
    totalXp,
  };
}

async function ensureAndFetchProfile(
  supabaseUser: User,
  preferredUsername?: string,
): Promise<AuthUser> {
  if (!supabase) {
    return mapProfileRowToAuthUser(supabaseUser, null, preferredUsername);
  }

  const { data: existing, error: selectError } = await supabase
    .from('profiles')
    .select(PROFILE_SELECT_FIELDS)
    .eq('id', supabaseUser.id)
    .maybeSingle<SupabaseProfileRow>();

  if (!selectError && existing) {
    return mapProfileRowToAuthUser(supabaseUser, existing, preferredUsername);
  }

  const metaUsername =
    typeof supabaseUser.user_metadata?.username === 'string'
      ? supabaseUser.user_metadata.username.trim()
      : '';
  const resolvedUsername =
    preferredUsername?.trim() ||
    metaUsername ||
    supabaseUser.email?.split('@')[0]?.trim() ||
    'Player';

  const { data: upserted, error: upsertError } = await supabase
    .from('profiles')
    .upsert(
      {
        id: supabaseUser.id,
        username: resolvedUsername,
        total_xp: 0,
      },
      { onConflict: 'id' },
    )
    .select(PROFILE_SELECT_FIELDS)
    .maybeSingle<SupabaseProfileRow>();

  if (!upsertError && upserted) {
    return mapProfileRowToAuthUser(supabaseUser, upserted, resolvedUsername);
  }

  return mapProfileRowToAuthUser(supabaseUser, existing ?? null, resolvedUsername);
}

export function getInitialAuthSession(): AuthSession {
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
  return activeAuthUserId;
}

export function isGuestOrUnauthenticated(): boolean {
  return activeAuthUserId === null;
}

export function getUserStoragePrefix(): string {
  return activeAuthUserId ? `goalline_u_${activeAuthUserId}_` : 'goalline_';
}

export async function hydrateSupabaseSession(): Promise<AuthSession> {
  if (!supabase) {
    setActiveAuthUserId(null);
    return getInitialAuthSession();
  }

  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (session?.user) {
      setActiveAuthUserId(session.user.id);
      try {
        sessionStorage.removeItem(GUEST_TAB_KEY);
      } catch {
        // ignore
      }
      const user = await ensureAndFetchProfile(session.user);
      return { mode: 'user', user };
    }
  } catch {
    // Fall back cleanly if session retrieval fails
  }

  setActiveAuthUserId(null);
  return getInitialAuthSession();
}

export function subscribeToAuthChanges(
  onUpdate: (payload: { event: AuthChangeEvent; session: AuthSession }) => void,
): () => void {
  if (!supabase) {
    return () => {};
  }

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange(
    (event: AuthChangeEvent, sbSession: Session | null) => {
      if (sbSession?.user) {
        setActiveAuthUserId(sbSession.user.id);
        try {
          sessionStorage.removeItem(GUEST_TAB_KEY);
        } catch {
          // ignore
        }
        clearGuestMemoryStore();
        void ensureAndFetchProfile(sbSession.user).then((user) => {
          onUpdate({ event, session: { mode: 'user', user } });
        });
      } else {
        setActiveAuthUserId(null);
        onUpdate({ event, session: getInitialAuthSession() });
      }
    },
  );

  return () => {
    subscription.unsubscribe();
  };
}

export async function signUpWithProfile(params: {
  username: string;
  email: string;
  password: string;
}): Promise<
  | { ok: true; session: AuthSession; needsEmailConfirmation?: boolean; email?: string }
  | { ok: false; error: string }
> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error:
        'Cloud accounts are not configured yet. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
    };
  }

  const cleanUsername = params.username.trim();
  const cleanEmail = params.email.trim().toLowerCase();
  const password = params.password;

  if (cleanUsername.length < 2 || cleanUsername.length > 24) {
    return { ok: false, error: 'Username must be between 2 and 24 characters.' };
  }
  if (!/^[a-zA-Z0-9_.\- ]+$/.test(cleanUsername)) {
    return {
      ok: false,
      error: 'Username can only contain letters, numbers, spaces, dots, dashes, or underscores.',
    };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }

  const escapedUsername = cleanUsername.replace(/[%_\\]/g, '\\$&');
  const { data: existingUsername } = await supabase
    .from('profiles')
    .select('id')
    .ilike('username', escapedUsername)
    .limit(1);

  if (existingUsername && existingUsername.length > 0) {
    return { ok: false, error: 'That username is already taken. Please pick another.' };
  }

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password,
    options: {
      data: { username: cleanUsername },
      emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
    },
  });

  if (error) {
    const lower = error.message.toLowerCase();
    if (lower.includes('already registered') || lower.includes('already exists')) {
      return {
        ok: false,
        error: 'An account with this email already exists. Try logging in instead.',
      };
    }
    return { ok: false, error: error.message };
  }

  if (!data.user) {
    return { ok: false, error: 'Unable to create your account right now. Please try again.' };
  }

  // Attempt to insert matching profile row immediately; if email confirmation blocks RLS,
  // ensureAndFetchProfile will also bootstrap it on first authenticated session.
  const { error: insertError } = await supabase.from('profiles').insert({
    id: data.user.id,
    username: cleanUsername,
  });

  if (insertError && insertError.code !== '23505') {
    // Ignore RLS deferral when session isn't active yet; surface real duplicate username errors.
    if (
      insertError.message.toLowerCase().includes('username') &&
      insertError.message.toLowerCase().includes('unique')
    ) {
      return { ok: false, error: 'That username is already taken. Please pick another.' };
    }
  }

  if (!data.session) {
    return {
      ok: true,
      needsEmailConfirmation: true,
      email: cleanEmail,
      session: { mode: 'none', user: null },
    };
  }

  setActiveAuthUserId(data.user.id);
  try {
    sessionStorage.removeItem(GUEST_TAB_KEY);
  } catch {
    // ignore
  }
  clearGuestMemoryStore();

  const authUser = await ensureAndFetchProfile(data.user, cleanUsername);

  return {
    ok: true,
    needsEmailConfirmation: false,
    session: { mode: 'user', user: authUser },
  };
}

export async function logInWithCredentials(params: {
  email: string;
  password: string;
}): Promise<{ ok: true; session: AuthSession } | { ok: false; error: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error:
        'Cloud accounts are not configured yet. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
    };
  }

  const cleanEmail = params.email.trim().toLowerCase();
  const password = params.password;

  if (!cleanEmail) {
    return { ok: false, error: 'Enter your email address.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Please enter the email address registered to your account.' };
  }
  if (!password) {
    return { ok: false, error: 'Enter your password.' };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });

  if (error || !data.user) {
    const msg = error?.message ?? 'Unable to sign in right now.';
    if (msg.toLowerCase().includes('invalid login credentials')) {
      return { ok: false, error: 'Incorrect email or password. Please try again.' };
    }
    return { ok: false, error: msg };
  }

  setActiveAuthUserId(data.user.id);
  try {
    sessionStorage.removeItem(GUEST_TAB_KEY);
  } catch {
    // ignore
  }
  clearGuestMemoryStore();

  const authUser = await ensureAndFetchProfile(data.user);

  return {
    ok: true,
    session: { mode: 'user', user: authUser },
  };
}

export async function requestPasswordReset(
  email: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error:
        'Cloud accounts are not configured yet. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
    };
  }

  const cleanEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
    redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function completePasswordRecovery(
  newPassword: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }
  if (newPassword.length < 6) {
    return { ok: false, error: 'New password must be at least 6 characters.' };
  }
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export function enterGuestSession(): AuthSession {
  setActiveAuthUserId(null);
  try {
    sessionStorage.setItem(GUEST_TAB_KEY, '1');
  } catch {
    // ignore
  }
  return { mode: 'guest', user: null };
}

export async function logOutSession(): Promise<AuthSession> {
  if (supabase) {
    try {
      await supabase.auth.signOut();
    } catch {
      // Proceed cleanly with local state reset even if signOut request fails
    }
  }
  setActiveAuthUserId(null);
  try {
    sessionStorage.removeItem(GUEST_TAB_KEY);
  } catch {
    // ignore
  }
  clearGuestMemoryStore();
  return { mode: 'none', user: null };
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

export async function updateUserUsername(params: {
  userId: string;
  nextUsername: string;
}): Promise<{ ok: true; session: AuthSession } | { ok: false; error: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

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

  const {
    data: { user: sbUser },
  } = await supabase.auth.getUser();

  if (!sbUser || sbUser.id !== params.userId) {
    return { ok: false, error: 'Please sign in again to update your username.' };
  }

  const { data: currentProfile, error: loadError } = await supabase
    .from('profiles')
    .select(PROFILE_SELECT_FIELDS)
    .eq('id', params.userId)
    .maybeSingle<SupabaseProfileRow>();

  if (loadError) {
    return { ok: false, error: 'Could not load your profile right now. Please try again.' };
  }

  const currentAuthUser = mapProfileRowToAuthUser(sbUser, currentProfile);
  const cooldown = getUsernameCooldownStatus(currentAuthUser);
  if (!cooldown.canChange) {
    const unit = cooldown.daysRemaining === 1 ? 'day' : 'days';
    return {
      ok: false,
      error: `You can change your username again in ${cooldown.daysRemaining} ${unit}.`,
    };
  }

  if (cleanUsername === currentAuthUser.username) {
    return { ok: false, error: 'Enter a different username to save changes.' };
  }

  const escapedUsername = cleanUsername.replace(/[%_\\]/g, '\\$&');
  const { data: taken } = await supabase
    .from('profiles')
    .select('id')
    .ilike('username', escapedUsername)
    .neq('id', params.userId)
    .limit(1);

  if (taken && taken.length > 0) {
    return { ok: false, error: 'That username is already taken. Please pick another.' };
  }

  const nowIso = new Date().toISOString();
  const { data: updatedRow, error: updateError } = await supabase
    .from('profiles')
    .upsert(
      {
        id: params.userId,
        username: cleanUsername,
        last_username_change_at: nowIso,
      },
      { onConflict: 'id' },
    )
    .select(PROFILE_SELECT_FIELDS)
    .single<SupabaseProfileRow>();

  if (updateError || !updatedRow) {
    const msg = updateError?.message?.toLowerCase() ?? '';
    if (msg.includes('unique') || msg.includes('duplicate')) {
      return { ok: false, error: 'That username is already taken. Please pick another.' };
    }
    return { ok: false, error: updateError?.message || 'Unable to update username right now.' };
  }

  await supabase.auth.updateUser({ data: { username: cleanUsername } }).catch(() => {});

  return {
    ok: true,
    session: {
      mode: 'user',
      user: mapProfileRowToAuthUser(sbUser, updatedRow, cleanUsername),
    },
  };
}

export async function updateUserProfileDetails(params: {
  userId: string;
  favoriteClub?: string;
  favoriteClubKey?: string;
  favoritePlayer?: string;
  bio?: string;
  country?: string;
}): Promise<{ ok: true; session: AuthSession } | { ok: false; error: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const {
    data: { user: sbUser },
  } = await supabase.auth.getUser();

  if (!sbUser || sbUser.id !== params.userId) {
    return { ok: false, error: 'Please sign in again to save profile changes.' };
  }

  const sanitizeText = (value: string | undefined, maxLen: number): string =>
    (value ?? '').replace(/\s+/g, ' ').trim().slice(0, maxLen);

  const updates: {
    favorite_club?: string;
    favorite_player?: string;
    bio?: string;
  } = {};

  if (params.favoriteClub !== undefined) {
    updates.favorite_club = sanitizeText(params.favoriteClub, 60);
  }
  if (params.favoritePlayer !== undefined) {
    updates.favorite_player = sanitizeText(params.favoritePlayer, 60);
  }
  if (params.bio !== undefined) {
    updates.bio = params.bio.replace(/\r?\n/g, ' ').trim().slice(0, 160);
  }

  let updatedRow: SupabaseProfileRow | null = null;
  if (Object.keys(updates).length > 0) {
    const { data, error: updateError } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', params.userId)
      .select(PROFILE_SELECT_FIELDS)
      .single<SupabaseProfileRow>();

    if (updateError || !data) {
      return {
        ok: false,
        error: updateError?.message || 'Unable to save profile details right now.',
      };
    }
    updatedRow = data;
  } else {
    const { data } = await supabase
      .from('profiles')
      .select(PROFILE_SELECT_FIELDS)
      .eq('id', params.userId)
      .maybeSingle<SupabaseProfileRow>();
    updatedRow = data ?? null;
  }

  let latestUser = sbUser;
  if (params.country !== undefined) {
    const cleanCountry = sanitizeText(params.country, 56);
    const { data: userMetaResult } = await supabase.auth
      .updateUser({ data: { country: cleanCountry } })
      .catch(() => ({ data: { user: null } }));
    if (userMetaResult?.user) {
      latestUser = userMetaResult.user;
    }
  }

  return {
    ok: true,
    session: {
      mode: 'user',
      user: mapProfileRowToAuthUser(latestUser, updatedRow),
    },
  };
}

export async function syncProfileTotalXp(
  userId: string,
  totalXp: number,
): Promise<number | null> {
  if (!isSupabaseConfigured || !supabase || !userId) return null;
  const safeXp = Math.max(0, Math.round(totalXp));
  const { data, error } = await supabase
    .from('profiles')
    .update({ total_xp: safeXp })
    .eq('id', userId)
    .select('total_xp')
    .maybeSingle<{ total_xp: number | null }>();

  if (error) return null;
  return typeof data?.total_xp === 'number' ? data.total_xp : safeXp;
}

export async function searchPublicProfiles(
  rawQuery: string,
): Promise<PublicPlayerProfile[]> {
  const trimmed = rawQuery.trim();
  if (!isSupabaseConfigured || !supabase || trimmed.length < 2) {
    return [];
  }

  const escaped = trimmed.replace(/[%_\\]/g, '\\$&');
  const { data, error } = await supabase
    .from('profiles')
    .select(PUBLIC_SEARCH_SELECT_FIELDS)
    .ilike('username', `%${escaped}%`)
    .limit(5);

  if (error || !Array.isArray(data)) {
    return [];
  }

  const rows = data as SupabaseProfileRow[];
  return rows
    .filter((row): row is SupabaseProfileRow & { username: string } =>
      Boolean(row?.id && typeof row.username === 'string' && row.username.trim().length > 0),
    )
    .map((row) => {
      const favoriteClub = (row.favorite_club ?? '').trim();
      return {
        id: row.id,
        username: row.username.trim(),
        favoriteClub,
        favoriteClubKey: favoriteClub ? deriveClubKey(favoriteClub) : '',
        favoritePlayer: (row.favorite_player ?? '').trim(),
        bio: (row.bio ?? '').trim(),
        totalXp:
          typeof row.total_xp === 'number' && Number.isFinite(row.total_xp)
            ? Math.max(0, Math.round(row.total_xp))
            : 0,
      };
    });
}
