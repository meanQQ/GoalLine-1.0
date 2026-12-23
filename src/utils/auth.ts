import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js';
import { getClubLogoMeta } from '../data/clubLogos';
import { isSupabaseConfigured, supabase, supabaseProjectHost } from '../lib/supabase';
import type { PlayableModeSlug, RecentPlayedMode } from '../types/game';
import { SITE_URL } from './share';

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
  needsUsernameSetup?: boolean;
}

export interface AuthSession {
  mode: AuthMode;
  user: AuthUser | null;
}

export interface PublicPlayerProfile {
  id: string;
  username: string;
  avatarUrl?: string;
  favoriteClub: string;
  favoriteClubKey: string;
  favoritePlayer: string;
  bio: string;
  countryRegion?: string;
  totalXp: number;
  recentModes?: RecentPlayedMode[];
}

interface SupabaseProfileRow {
  id: string;
  username?: string | null;
  display_name?: string | null;
  avatar_url?: string | null;
  avatar?: string | null;
  favorite_club?: string | null;
  favorite_player?: string | null;
  bio?: string | null;
  country_region?: string | null;
  total_xp?: number | string | null;
  recent_modes?: unknown;
  last_username_change_at?: string | null;
}

const USERNAME_COOLDOWN_DAYS = 30;
const USERNAME_COOLDOWN_MS = USERNAME_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;
const GUEST_TAB_KEY = 'goalline_guest_tab_v1';
const AUTH_EMAIL_REDIRECT_URL = SITE_URL;

const PROFILE_SELECT_FIELDS =
  'id, username, favorite_club, favorite_player, bio, total_xp, last_username_change_at';
const PUBLIC_PLAYER_EXTENDED_FIELDS =
  'id, username, avatar_url, favorite_club, favorite_player, bio, country_region, total_xp, recent_modes';
const PUBLIC_PLAYER_BASE_FIELDS =
  'id, username, favorite_club, favorite_player, bio, total_xp';
const PUBLIC_PLAYER_MINIMAL_FIELDS = 'id, username';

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

const inFlightProfileLoads = new Map<string, Promise<AuthUser>>();

async function isUsernameTakenByOther(
  candidateUsername: string,
  excludeUserId?: string,
): Promise<boolean> {
  if (!supabase) return false;
  const escaped = candidateUsername.replace(/[%_\\]/g, '\\$&');

  // 1. Prefer SECURITY DEFINER RPC (returns only boolean, zero PII or row IDs).
  const rpcRes = await supabase.rpc('is_username_available', {
    candidate: candidateUsername,
    exclude_user_id: excludeUserId ?? null,
  });
  if (!rpcRes.error && typeof rpcRes.data === 'boolean') {
    return !rpcRes.data;
  }

  // 2. Fallback strictly to the separated public_profiles view (no private owner columns exposed).
  const viewQuery = supabase.from('public_profiles').select('id').ilike('username', escaped).limit(1);
  const viewRes = excludeUserId ? await viewQuery.neq('id', excludeUserId) : await viewQuery;
  if (!viewRes.error) {
    return Array.isArray(viewRes.data) && viewRes.data.length > 0;
  }

  return false;
}

function sanitizeCandidateUsername(raw: string): string {
  return raw
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_.\- ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24)
    .trim();
}

const PENDING_SIGNUP_USER_PREFIX = 'goalline_pending_signup_u_v1_';
const PENDING_SIGNUP_EMAIL_PREFIX = 'goalline_pending_signup_e_v1_';

function savePendingSignupUsername(params: {
  userId?: string;
  email?: string;
  username: string;
}): void {
  const clean = params.username.trim();
  if (!clean) return;
  try {
    if (typeof localStorage !== 'undefined') {
      if (params.userId) {
        localStorage.setItem(`${PENDING_SIGNUP_USER_PREFIX}${params.userId}`, clean);
      }
      if (params.email) {
        localStorage.setItem(
          `${PENDING_SIGNUP_EMAIL_PREFIX}${params.email.trim().toLowerCase()}`,
          clean,
        );
      }
    }
  } catch {
    // ignore storage errors
  }
}

function readPendingSignupUsername(supabaseUser: User): string | undefined {
  try {
    if (typeof localStorage !== 'undefined') {
      const byId = localStorage.getItem(`${PENDING_SIGNUP_USER_PREFIX}${supabaseUser.id}`)?.trim();
      if (byId) return byId;
      const email = supabaseUser.email?.trim().toLowerCase();
      if (email) {
        const byEmail = localStorage.getItem(`${PENDING_SIGNUP_EMAIL_PREFIX}${email}`)?.trim();
        if (byEmail) return byEmail;
      }
    }
  } catch {
    // ignore storage errors
  }
  return undefined;
}

function clearPendingSignupUsername(userId?: string, email?: string | null): void {
  try {
    if (typeof localStorage !== 'undefined') {
      if (userId) {
        localStorage.removeItem(`${PENDING_SIGNUP_USER_PREFIX}${userId}`);
      }
      const normEmail = email?.trim().toLowerCase();
      if (normEmail) {
        localStorage.removeItem(`${PENDING_SIGNUP_EMAIL_PREFIX}${normEmail}`);
      }
    }
  } catch {
    // ignore storage errors
  }
}

function buildInitialUsernameCandidates(
  supabaseUser: User,
  preferredUsername?: string,
): string[] {
  const meta = (supabaseUser.user_metadata ?? {}) as Record<string, unknown>;
  const explicitMetaUsername = typeof meta.username === 'string' ? meta.username : undefined;
  const pendingSignupUsername = readPendingSignupUsername(supabaseUser);

  const rawSources: Array<{ value: string | undefined; isExplicitSignup: boolean }> = [
    { value: preferredUsername, isExplicitSignup: true },
    { value: explicitMetaUsername, isExplicitSignup: true },
    { value: pendingSignupUsername, isExplicitSignup: true },
    {
      value: typeof meta.preferred_username === 'string' ? meta.preferred_username : undefined,
      isExplicitSignup: false,
    },
    {
      value: typeof meta.user_name === 'string' ? meta.user_name : undefined,
      isExplicitSignup: false,
    },
    {
      value: typeof meta.full_name === 'string' ? meta.full_name : undefined,
      isExplicitSignup: false,
    },
    {
      value: typeof meta.name === 'string' ? meta.name : undefined,
      isExplicitSignup: false,
    },
    { value: supabaseUser.email?.split('@')[0], isExplicitSignup: false },
  ];

  const candidates: string[] = [];
  for (const src of rawSources) {
    if (typeof src.value !== 'string') continue;
    const sanitized = sanitizeCandidateUsername(src.value);
    if (sanitized.length < 2) continue;
    const upper = sanitized.toUpperCase();
    if (!src.isExplicitSignup && (upper === 'FOUNDER' || upper === 'ADMIN')) {
      continue;
    }
    if (!candidates.some((c) => c.toLowerCase() === sanitized.toLowerCase())) {
      candidates.push(sanitized);
    }
  }

  if (candidates.length === 0) {
    candidates.push(`Player_${supabaseUser.id.slice(0, 6)}`);
  }

  return candidates;
}

const PENDING_USERNAME_SETUP_PREFIX = 'goalline_pending_username_setup_v1_';

function isGoogleOAuthUser(supabaseUser: User): boolean {
  const provider = supabaseUser.app_metadata?.provider;
  const providers = supabaseUser.app_metadata?.providers;
  if (provider === 'google') return true;
  if (Array.isArray(providers) && providers.includes('google')) return true;
  return Boolean(supabaseUser.identities?.some((identity) => identity.provider === 'google'));
}

function getLocalPendingUsernameSetup(userId: string): boolean {
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(`${PENDING_USERNAME_SETUP_PREFIX}${userId}`) === '1';
    }
  } catch {
    // ignore storage errors
  }
  return false;
}

function setLocalPendingUsernameSetup(userId: string, pending: boolean): void {
  try {
    if (typeof localStorage !== 'undefined') {
      const key = `${PENDING_USERNAME_SETUP_PREFIX}${userId}`;
      if (pending) {
        localStorage.setItem(key, '1');
      } else {
        localStorage.removeItem(key);
      }
    }
  } catch {
    // ignore storage errors
  }
}

function mapProfileRowToAuthUser(
  supabaseUser: User,
  row: SupabaseProfileRow | null,
  fallbackUsername?: string,
  overrideNeedsUsernameSetup?: boolean,
): AuthUser {
  const candidates = buildInitialUsernameCandidates(supabaseUser, fallbackUsername);
  const username = row?.username?.trim() || candidates[0] || 'Player';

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

  const metaNeedsSetup = supabaseUser.user_metadata?.username_needs_setup;
  const needsUsernameSetup =
    overrideNeedsUsernameSetup !== undefined
      ? overrideNeedsUsernameSetup
      : metaNeedsSetup === true ||
        (metaNeedsSetup !== false && getLocalPendingUsernameSetup(supabaseUser.id));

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
    needsUsernameSetup,
  };
}

async function ensureAndFetchProfileInternal(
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

  // If the profile query itself failed transiently, never overwrite existing DB state.
  if (selectError) {
    return mapProfileRowToAuthUser(supabaseUser, existing ?? null, preferredUsername);
  }

  const metaUsername =
    typeof supabaseUser.user_metadata?.username === 'string'
      ? supabaseUser.user_metadata.username.trim()
      : '';
  const pendingSignupUsername = readPendingSignupUsername(supabaseUser);
  const explicitSignupUsername =
    preferredUsername?.trim() || metaUsername || pendingSignupUsername || '';
  const emailPrefix = supabaseUser.email?.split('@')[0]?.trim() || '';

  if (existing && existing.username?.trim()) {
    const existingName = existing.username.trim();
    // Only repair an auto-triggered email-prefix username if an explicit signup username exists
    // and the user hasn't already changed their username. Never overwrite a real custom username.
    const shouldRepairTriggeredPrefix =
      !isGoogleOAuthUser(supabaseUser) &&
      Boolean(explicitSignupUsername) &&
      existing.last_username_change_at == null &&
      Boolean(emailPrefix) &&
      existingName.toLowerCase() === emailPrefix.toLowerCase() &&
      explicitSignupUsername.toLowerCase() !== existingName.toLowerCase();

    if (shouldRepairTriggeredPrefix) {
      const taken = await isUsernameTakenByOther(explicitSignupUsername, supabaseUser.id);
      if (!taken) {
        const { data: repaired } = await supabase
          .from('profiles')
          .update({ username: explicitSignupUsername })
          .eq('id', supabaseUser.id)
          .select(PROFILE_SELECT_FIELDS)
          .maybeSingle<SupabaseProfileRow>();

        if (repaired && repaired.username?.trim()) {
          clearPendingSignupUsername(supabaseUser.id, supabaseUser.email);
          if (!metaUsername) {
            void supabase.auth
              .updateUser({ data: { username: repaired.username.trim() } })
              .catch(() => {});
          }
          return mapProfileRowToAuthUser(supabaseUser, repaired, repaired.username.trim());
        }
      }
    }

    clearPendingSignupUsername(supabaseUser.id, supabaseUser.email);
    return mapProfileRowToAuthUser(supabaseUser, existing, preferredUsername);
  }

  const candidates = buildInitialUsernameCandidates(supabaseUser, preferredUsername);
  const baseName = candidates[0] || `Player_${supabaseUser.id.slice(0, 6)}`;
  const attemptUsernames = [
    ...candidates,
    `${baseName.slice(0, 18).trim()}_${supabaseUser.id.slice(0, 4)}`,
    `Player_${supabaseUser.id.slice(0, 8)}`,
    `Player_${Date.now().toString(36).slice(-6)}`,
  ];

  for (const candidateUsername of attemptUsernames) {
    const taken = await isUsernameTakenByOther(candidateUsername, supabaseUser.id);
    if (taken) {
      continue;
    }

    // Use UPDATE when row exists with empty username, otherwise INSERT (never upsert on id)
    // so an existing profile username can never be overwritten during auth callbacks.
    const { data: savedRow, error: writeError } = existing
      ? await supabase
          .from('profiles')
          .update({ username: candidateUsername })
          .eq('id', supabaseUser.id)
          .select(PROFILE_SELECT_FIELDS)
          .maybeSingle<SupabaseProfileRow>()
      : await supabase
          .from('profiles')
          .insert({
            id: supabaseUser.id,
            username: candidateUsername,
            total_xp: 0,
          })
          .select(PROFILE_SELECT_FIELDS)
          .maybeSingle<SupabaseProfileRow>();

    if (!writeError && savedRow) {
      clearPendingSignupUsername(supabaseUser.id, supabaseUser.email);
      if (!metaUsername && explicitSignupUsername && candidateUsername === explicitSignupUsername) {
        void supabase.auth
          .updateUser({ data: { username: candidateUsername } })
          .catch(() => {});
      }

      const isFirstTimeGoogle = !preferredUsername && isGoogleOAuthUser(supabaseUser);
      if (isFirstTimeGoogle) {
        setLocalPendingUsernameSetup(supabaseUser.id, true);
        void supabase.auth
          .updateUser({ data: { username_needs_setup: true } })
          .catch(() => {});
      }
      return mapProfileRowToAuthUser(
        supabaseUser,
        savedRow,
        candidateUsername,
        isFirstTimeGoogle ? true : undefined,
      );
    }

    // If INSERT conflicted on primary key (a concurrent trigger/callback created the row),
    // fetch and respect that existing row rather than overwriting it.
    if (writeError?.code === '23505') {
      const { data: raceExisting } = await supabase
        .from('profiles')
        .select(PROFILE_SELECT_FIELDS)
        .eq('id', supabaseUser.id)
        .maybeSingle<SupabaseProfileRow>();

      if (raceExisting && raceExisting.username?.trim()) {
        clearPendingSignupUsername(supabaseUser.id, supabaseUser.email);
        return mapProfileRowToAuthUser(supabaseUser, raceExisting, preferredUsername);
      }
      continue;
    }

    const msg = writeError?.message?.toLowerCase() ?? '';
    if (msg.includes('unique') || msg.includes('duplicate')) {
      continue;
    }
    break;
  }

  return mapProfileRowToAuthUser(supabaseUser, existing ?? null, baseName);
}

async function ensureAndFetchProfile(
  supabaseUser: User,
  preferredUsername?: string,
): Promise<AuthUser> {
  const existingPromise = inFlightProfileLoads.get(supabaseUser.id);
  if (existingPromise) {
    return existingPromise;
  }
  const promise = ensureAndFetchProfileInternal(supabaseUser, preferredUsername).finally(() => {
    inFlightProfileLoads.delete(supabaseUser.id);
  });
  inFlightProfileLoads.set(supabaseUser.id, promise);
  return promise;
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

/**
 * Synchronously reads the user ID from Supabase's persisted browser session token
 * (if present) strictly as a boot-time UI hint while `hydrateSupabaseSession()` validates
 * the session asynchronously. Never grants backend/data authority by itself.
 */
export function getPersistedSupabaseUserId(): string | null {
  if (typeof localStorage === 'undefined' || !isSupabaseConfigured) return null;
  try {
    const projectRef = supabaseProjectHost.split('.')[0]?.trim();
    const preferredKey = projectRef ? `sb-${projectRef}-auth-token` : null;
    const candidateKeys: string[] = [];
    if (preferredKey) candidateKeys.push(preferredKey);

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && /^sb-.+-auth-token$/.test(key) && key !== preferredKey) {
        candidateKeys.push(key);
      }
    }

    for (const key of candidateKeys) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as {
        access_token?: unknown;
        refresh_token?: unknown;
        user?: { id?: unknown } | null;
        currentSession?: {
          access_token?: unknown;
          refresh_token?: unknown;
          user?: { id?: unknown } | null;
        } | null;
      };
      const sessionObj =
        parsed && typeof parsed === 'object' && parsed.currentSession
          ? parsed.currentSession
          : parsed;
      const userId =
        sessionObj &&
        typeof sessionObj === 'object' &&
        sessionObj.user &&
        typeof sessionObj.user.id === 'string' &&
        sessionObj.user.id.trim().length > 0
          ? sessionObj.user.id.trim()
          : null;
      const hasToken = Boolean(
        sessionObj &&
          typeof sessionObj === 'object' &&
          ((typeof sessionObj.access_token === 'string' && sessionObj.access_token.length > 0) ||
            (typeof sessionObj.refresh_token === 'string' && sessionObj.refresh_token.length > 0)),
      );
      if (userId && hasToken) return userId;
    }
  } catch {
    // ignore storage or JSON parse errors
  }
  return null;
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

  if (await isUsernameTakenByOther(cleanUsername)) {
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

  // Persist chosen username in local pending storage in case email confirmation happens
  // before RLS allows writing to public.profiles or before user_metadata hydrates.
  savePendingSignupUsername({
    userId: data.user.id,
    email: cleanEmail,
    username: cleanUsername,
  });

  if (data.session) {
    const { error: insertError } = await supabase.from('profiles').insert({
      id: data.user.id,
      username: cleanUsername,
    });

    if (insertError && insertError.code !== '23505') {
      if (
        insertError.message.toLowerCase().includes('username') &&
        insertError.message.toLowerCase().includes('unique')
      ) {
        return { ok: false, error: 'That username is already taken. Please pick another.' };
      }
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

export async function signInWithGoogleOAuth(): Promise<
  { ok: true } | { ok: false; error: string }
> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error:
        'Cloud accounts are not configured yet. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
    };
  }

  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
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
    redirectTo: AUTH_EMAIL_REDIRECT_URL,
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

  if (await isUsernameTakenByOther(cleanUsername, params.userId)) {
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

  setLocalPendingUsernameSetup(params.userId, false);
  await supabase.auth
    .updateUser({ data: { username: cleanUsername, username_needs_setup: false } })
    .catch(() => {});

  return {
    ok: true,
    session: {
      mode: 'user',
      user: mapProfileRowToAuthUser(sbUser, updatedRow, cleanUsername, false),
    },
  };
}

export async function completeInitialUsernameSetup(params: {
  userId: string;
  username: string;
}): Promise<{ ok: true; session: AuthSession } | { ok: false; error: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const cleanUsername = params.username.trim();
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
    return { ok: false, error: 'Please sign in again to save your username.' };
  }

  if (await isUsernameTakenByOther(cleanUsername, params.userId)) {
    return { ok: false, error: 'That username is already taken. Please pick another.' };
  }

  const { data: updatedRow, error: updateError } = await supabase
    .from('profiles')
    .upsert(
      {
        id: params.userId,
        username: cleanUsername,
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
    return { ok: false, error: updateError?.message || 'Unable to save username right now.' };
  }

  setLocalPendingUsernameSetup(params.userId, false);
  const { data: metaData } = await supabase.auth
    .updateUser({ data: { username: cleanUsername, username_needs_setup: false } })
    .catch(() => ({ data: { user: null } }));

  const latestUser = metaData?.user ?? sbUser;

  return {
    ok: true,
    session: {
      mode: 'user',
      user: mapProfileRowToAuthUser(latestUser, updatedRow, cleanUsername, false),
    },
  };
}

export async function updateUserEmail(params: {
  userId: string;
  nextEmail: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const cleanEmail = params.nextEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  const {
    data: { user: sbUser },
  } = await supabase.auth.getUser();

  if (!sbUser || sbUser.id !== params.userId) {
    return { ok: false, error: 'Please sign in again to change your email.' };
  }

  const currentEmail = (sbUser.email ?? '').trim().toLowerCase();
  if (cleanEmail === currentEmail) {
    return { ok: false, error: 'Enter a new email address different from your current email.' };
  }

  const { error } = await supabase.auth.updateUser(
    { email: cleanEmail },
    { emailRedirectTo: AUTH_EMAIL_REDIRECT_URL },
  );

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function updateUserPassword(params: {
  userId: string;
  currentPassword: string;
  newPassword: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  if (!params.currentPassword) {
    return { ok: false, error: 'Please enter your current password.' };
  }
  if (params.newPassword.length < 6) {
    return { ok: false, error: 'New password must be at least 6 characters.' };
  }
  if (params.newPassword === params.currentPassword) {
    return {
      ok: false,
      error: 'New password must be different from your current password.',
    };
  }

  const {
    data: { user: sbUser },
  } = await supabase.auth.getUser();

  if (!sbUser || sbUser.id !== params.userId || !sbUser.email) {
    return { ok: false, error: 'Please sign in again to update your password.' };
  }

  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: sbUser.email,
    password: params.currentPassword,
  });

  if (verifyError) {
    const msg = verifyError.message.toLowerCase();
    if (msg.includes('invalid login credentials') || msg.includes('invalid')) {
      return { ok: false, error: 'Current password is incorrect. Please try again.' };
    }
    return { ok: false, error: verifyError.message };
  }

  const { error } = await supabase.auth.updateUser({
    password: params.newPassword,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

interface SupabaseErrorLike {
  code?: string | null;
  message?: string | null;
  details?: string | null;
  hint?: string | null;
  status?: number | null;
}

function formatSupabaseError(
  context: string,
  err: SupabaseErrorLike | null | undefined,
): string {
  const parts: string[] = [];
  if (err?.code) parts.push(`Code: ${err.code}`);
  if (typeof err?.status === 'number') parts.push(`Status: ${err.status}`);
  parts.push(`Message: ${err?.message?.trim() || 'Unknown Supabase error'}`);
  if (err?.details?.trim()) parts.push(`Details: ${err.details.trim()}`);
  if (err?.hint?.trim()) parts.push(`Hint: ${err.hint.trim()}`);
  if (err?.code === '42501') {
    parts.push(
      'SQL Fix: Apply supabase/migrations/20261220_security_rls_hardening.sql (owner-only RLS on public.profiles + read-only public_profiles view).',
    );
  }
  if (supabaseProjectHost) parts.push(`Project: ${supabaseProjectHost}`);

  console.warn(`[GoalLine] ${context}:`, {
    code: err?.code ?? null,
    status: err?.status ?? null,
    message: err?.message ?? null,
    details: err?.details ?? null,
    hint: err?.hint ?? null,
    projectHost: supabaseProjectHost || null,
  });

  return `${context} — ${parts.join(' | ')}`;
}

export async function updateUserProfileDetails(params: {
  userId: string;
  currentUsername?: string;
  favoriteClub?: string;
  favoriteClubKey?: string;
  favoritePlayer?: string;
  bio?: string;
  country?: string;
}): Promise<{ ok: true; session: AuthSession } | { ok: false; error: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error:
        'Supabase client is not configured (missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY).',
    };
  }

  // 1. Verify an active Supabase session exists before touching public.profiles
  const {
    data: { session: activeSession },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) {
    return {
      ok: false,
      error: formatSupabaseError('Session check failed', sessionError),
    };
  }

  if (!activeSession || !activeSession.access_token || !activeSession.user) {
    console.warn('[GoalLine] Save profile aborted: no active Supabase session', {
      projectHost: supabaseProjectHost || null,
    });
    return {
      ok: false,
      error: `Auth Error: No active Supabase session (Project: ${supabaseProjectHost || 'unknown'}). Please sign in again before saving.`,
    };
  }

  if (activeSession.user.id !== params.userId) {
    return {
      ok: false,
      error: 'Auth Error: Active session user does not match profile ID. Please refresh and sign in again.',
    };
  }

  const {
    data: { user: sbUser },
    error: getUserError,
  } = await supabase.auth.getUser();

  if (getUserError) {
    return {
      ok: false,
      error: formatSupabaseError('Auth verification failed', getUserError),
    };
  }

  if (!sbUser || sbUser.id !== params.userId) {
    return {
      ok: false,
      error: `Auth Error: Session could not be verified against ${supabaseProjectHost || 'Supabase'}. Please sign in again.`,
    };
  }

  const sanitizeText = (value: string | undefined, maxLen: number): string =>
    (value ?? '').replace(/\s+/g, ' ').trim().slice(0, maxLen);

  // 2. Build payload strictly with existing public.profiles columns (never username)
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

  // 3. Check existing row first so we UPDATE without touching username, or INSERT safely if missing
  const { data: existingRow, error: lookupError } = await supabase
    .from('profiles')
    .select(PROFILE_SELECT_FIELDS)
    .eq('id', params.userId)
    .maybeSingle<SupabaseProfileRow>();

  if (lookupError) {
    return {
      ok: false,
      error: formatSupabaseError('Profile lookup failed (public.profiles)', lookupError),
    };
  }

  let updatedRow: SupabaseProfileRow | null = existingRow ?? null;

  if (existingRow) {
    if (Object.keys(updates).length > 0) {
      const { data, error: updateError } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', params.userId)
        .select(PROFILE_SELECT_FIELDS)
        .maybeSingle<SupabaseProfileRow>();

      if (updateError) {
        return {
          ok: false,
          error: formatSupabaseError('Profile update failed (public.profiles)', updateError),
        };
      }

      if (!data) {
        return {
          ok: false,
          error: formatSupabaseError('Profile update blocked or returned 0 rows (public.profiles)', {
            code: 'PGRST116',
            message: 'Update affected 0 rows in public.profiles.',
            details: `Row id=${params.userId} exists but UPDATE returned no data.`,
            hint: 'Verify Row-Level Security (RLS) allows UPDATE on public.profiles where auth.uid() = id.',
          }),
        };
      }

      updatedRow = data;
    }
  } else {
    const safeInitialUsername =
      params.currentUsername?.trim() ||
      buildInitialUsernameCandidates(sbUser)[0] ||
      `Player_${params.userId.slice(0, 6)}`;

    const { data, error: insertError } = await supabase
      .from('profiles')
      .insert({
        id: params.userId,
        username: safeInitialUsername,
        total_xp: 0,
        ...updates,
      })
      .select(PROFILE_SELECT_FIELDS)
      .maybeSingle<SupabaseProfileRow>();

    if (insertError) {
      return {
        ok: false,
        error: formatSupabaseError('Profile insert failed (public.profiles)', insertError),
      };
    }

    if (!data) {
      return {
        ok: false,
        error: formatSupabaseError('Profile insert returned no row (public.profiles)', {
          code: 'PGRST116',
          message: 'Insert returned no data from public.profiles.',
          hint: 'Verify RLS allows INSERT and SELECT on public.profiles where auth.uid() = id.',
        }),
      };
    }

    updatedRow = data;
  }

  let latestUser = sbUser;
  if (params.country !== undefined) {
    const cleanCountry = sanitizeText(params.country, 56);
    const { data: userMetaResult, error: metaError } = await supabase.auth.updateUser({
      data: { country: cleanCountry },
    });

    if (metaError) {
      return {
        ok: false,
        error: formatSupabaseError('Country/region update failed (auth user metadata)', metaError),
      };
    }

    if (userMetaResult?.user) {
      latestUser = userMetaResult.user;
    }
  }

  const preservedUsername =
    updatedRow?.username?.trim() || existingRow?.username?.trim() || params.currentUsername?.trim();

  return {
    ok: true,
    session: {
      mode: 'user',
      user: mapProfileRowToAuthUser(latestUser, updatedRow, preservedUsername),
    },
  };
}

export async function syncProfileTotalXp(
  userId: string,
  totalXp: number,
): Promise<number | null> {
  if (!isSupabaseConfigured || !supabase || !userId) return null;
  const {
    data: { user: sbUser },
  } = await supabase.auth.getUser();
  if (!sbUser || sbUser.id !== userId) return null;

  const safeXp = Math.max(0, Math.round(totalXp));
  const { data, error } = await supabase
    .from('profiles')
    .update({ total_xp: safeXp })
    .eq('id', sbUser.id)
    .select('total_xp')
    .maybeSingle<{ total_xp: number | null }>();

  if (error) return null;
  return typeof data?.total_xp === 'number' ? data.total_xp : safeXp;
}

const VALID_RECENT_MODE_IDS = new Set<PlayableModeSlug>([
  'chronology',
  'rare_call',
  'true_false',
  'club_trail',
  'career_trail',
  'daily_quiz',
  'mystery_player',
  'transfer_chain',
  'higher_lower',
]);

function normalizeRecentModesColumn(raw: unknown): RecentPlayedMode[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const byMode = new Map<PlayableModeSlug, RecentPlayedMode>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Partial<RecentPlayedMode>;
    if (
      typeof candidate.modeId !== 'string' ||
      !VALID_RECENT_MODE_IDS.has(candidate.modeId as PlayableModeSlug)
    ) {
      continue;
    }
    const modeId = candidate.modeId as PlayableModeSlug;
    if (
      typeof candidate.lastPlayedAt !== 'string' ||
      !Number.isFinite(Date.parse(candidate.lastPlayedAt))
    ) {
      continue;
    }
    const existing = byMode.get(modeId);
    if (!existing || Date.parse(candidate.lastPlayedAt) > Date.parse(existing.lastPlayedAt)) {
      byMode.set(modeId, {
        modeId,
        lastPlayedAt: candidate.lastPlayedAt,
        ...(typeof candidate.lastScore === 'number' && Number.isFinite(candidate.lastScore)
          ? { lastScore: candidate.lastScore }
          : {}),
        ...(typeof candidate.maxScore === 'number' && Number.isFinite(candidate.maxScore)
          ? { maxScore: candidate.maxScore }
          : {}),
      });
    }
  }
  return Array.from(byMode.values())
    .sort((a, b) => Date.parse(b.lastPlayedAt) - Date.parse(a.lastPlayedAt))
    .slice(0, 9);
}

export async function syncProfileRecentModes(
  userId: string,
  recentModes: readonly RecentPlayedMode[],
): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !userId) return;
  try {
    const {
      data: { user: sbUser },
    } = await supabase.auth.getUser();
    if (!sbUser || sbUser.id !== userId) return;

    await supabase
      .from('profiles')
      .update({ recent_modes: recentModes.slice(0, 9) })
      .eq('id', sbUser.id);
  } catch {
    // Best-effort sync; ignore if recent_modes column is absent or offline
  }
}

export async function fetchProfileRecentModes(userId: string): Promise<RecentPlayedMode[]> {
  if (!isSupabaseConfigured || !supabase || !userId) return [];
  try {
    const {
      data: { user: sbUser },
    } = await supabase.auth.getUser();
    if (!sbUser || sbUser.id !== userId) return [];

    const { data, error } = await supabase
      .from('profiles')
      .select('recent_modes')
      .eq('id', sbUser.id)
      .maybeSingle<{ recent_modes?: unknown }>();
    if (error || !data) return [];
    return normalizeRecentModesColumn(data.recent_modes) ?? [];
  } catch {
    return [];
  }
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isMissingColumnError(err: SupabaseErrorLike | null | undefined): boolean {
  if (!err) return false;
  if (err.code === '42703' || err.code === 'PGRST204') return true;
  const msg = (err.message ?? '').toLowerCase();
  return (
    (msg.includes('column') && msg.includes('does not exist')) ||
    msg.includes('schema cache')
  );
}

function isMissingRelationError(err: SupabaseErrorLike | null | undefined): boolean {
  if (!err) return false;
  if (err.code === '42703' || err.code === 'PGRST204') return false;
  if (err.code === '42P01' || err.code === 'PGRST205') return true;
  const msg = (err.message ?? '').toLowerCase();
  if (msg.includes('column') && msg.includes('does not exist')) return false;
  return (
    msg.includes('could not find the table') ||
    (msg.includes('relation') && msg.includes('does not exist'))
  );
}

function isPermissionOrRlsError(err: SupabaseErrorLike | null | undefined): boolean {
  if (!err) return false;
  if (err.code === '42501') return true;
  const msg = (err.message ?? '').toLowerCase();
  return msg.includes('permission denied') || msg.includes('row-level security');
}

function sanitizeAvatarUrl(raw: string | null | undefined): string | undefined {
  const clean = (raw ?? '').trim();
  if (!clean || clean.startsWith('//')) return undefined;
  if (clean.startsWith('/')) {
    return /^\/[^\\]/.test(clean) ? clean : undefined;
  }
  try {
    const parsed = new URL(clean);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

function mapPublicProfileRow(row: SupabaseProfileRow | null | undefined): PublicPlayerProfile | null {
  if (!row?.id || typeof row.id !== 'string' || !row.id.trim()) {
    return null;
  }
  const rawUsername = typeof row.username === 'string' ? row.username.trim() : '';
  const rawDisplayName = typeof row.display_name === 'string' ? row.display_name.trim() : '';
  const username = rawUsername || rawDisplayName || 'GoalLine Player';
  const favoriteClub = (typeof row.favorite_club === 'string' ? row.favorite_club : '').trim();
  const favoritePlayer = (typeof row.favorite_player === 'string' ? row.favorite_player : '').trim();
  const bio = (typeof row.bio === 'string' ? row.bio : '').trim();
  const rawAvatar =
    typeof row.avatar_url === 'string' && row.avatar_url.trim()
      ? row.avatar_url
      : typeof row.avatar === 'string'
        ? row.avatar
        : null;
  const avatarUrl = sanitizeAvatarUrl(rawAvatar);
  const countryRegion =
    (typeof row.country_region === 'string' ? row.country_region : '').trim() || undefined;
  const recentModes = normalizeRecentModesColumn(row.recent_modes);
  const rawXp: unknown = row.total_xp;
  const parsedXp =
    typeof rawXp === 'number'
      ? rawXp
      : typeof rawXp === 'string' && rawXp.trim() !== ''
        ? Number(rawXp)
        : 0;
  return {
    id: row.id.trim(),
    username,
    ...(avatarUrl ? { avatarUrl } : {}),
    favoriteClub,
    favoriteClubKey: favoriteClub ? deriveClubKey(favoriteClub) : '',
    favoritePlayer,
    bio,
    ...(countryRegion ? { countryRegion } : {}),
    totalXp: Number.isFinite(parsedXp) ? Math.max(0, Math.round(parsedXp)) : 0,
    ...(recentModes ? { recentModes } : {}),
  };
}

/**
 * Schema Boundary:
 * - Private owner data / auth email: strictly read/written via `profiles` scoped to `auth.uid()` (and `auth.users`).
 * - Public usernames, badges, leaderboard, and profiles: strictly read from `public_profiles`.
 * - Billing / `payments`: NEVER insert, update, or mutate from frontend code (server-side webhooks only).
 */
export async function searchPublicProfiles(
  rawQuery: string,
): Promise<PublicPlayerProfile[]> {
  const trimmed = rawQuery.trim();
  if (!isSupabaseConfigured || !supabase || trimmed.length < 1) {
    return [];
  }

  const escapedIlike = trimmed.replace(/[%_\\]/g, '\\$&');
  const safeOrToken = trimmed
    .replace(/[,()*\\"'\\%_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const trySearchRelation = async (
    relation: 'public_profiles' | 'profiles',
  ): Promise<{ rows: SupabaseProfileRow[] | null; error: SupabaseErrorLike | null }> => {
    const fieldSets = [
      { fields: PUBLIC_PLAYER_EXTENDED_FIELDS, supportsMulti: safeOrToken.length >= 2 },
      { fields: PUBLIC_PLAYER_BASE_FIELDS, supportsMulti: safeOrToken.length >= 2 },
      { fields: PUBLIC_PLAYER_MINIMAL_FIELDS, supportsMulti: false },
    ];

    let lastError: SupabaseErrorLike | null = null;
    for (const { fields, supportsMulti } of fieldSets) {
      if (supportsMulti) {
        const multiRes = await supabase!
          .from(relation)
          .select(fields)
          .or(
            `username.ilike.%${safeOrToken}%,favorite_club.ilike.%${safeOrToken}%,favorite_player.ilike.%${safeOrToken}%`,
          )
          .limit(8);

        if (!multiRes.error && Array.isArray(multiRes.data)) {
          return { rows: multiRes.data as unknown as SupabaseProfileRow[], error: null };
        }
        lastError = multiRes.error ?? null;
        if (isMissingRelationError(multiRes.error) || isPermissionOrRlsError(multiRes.error)) {
          return { rows: null, error: lastError };
        }
      }

      const singleRes = await supabase!
        .from(relation)
        .select(fields)
        .ilike('username', `%${escapedIlike}%`)
        .limit(8);

      if (!singleRes.error && Array.isArray(singleRes.data)) {
        return { rows: singleRes.data as unknown as SupabaseProfileRow[], error: null };
      }
      lastError = singleRes.error ?? null;
      if (isMissingRelationError(singleRes.error) || isPermissionOrRlsError(singleRes.error)) {
        return { rows: null, error: lastError };
      }
      if (!isMissingColumnError(singleRes.error)) {
        break;
      }
    }

    return { rows: null, error: lastError };
  };

  try {
    let result = await trySearchRelation('public_profiles');
    if (
      result.error &&
      (isMissingRelationError(result.error) || isPermissionOrRlsError(result.error))
    ) {
      result = await trySearchRelation('profiles');
    }
    if (result.error || !Array.isArray(result.rows)) {
      return [];
    }

    const deduped = new Map<string, PublicPlayerProfile>();
    for (const row of result.rows) {
      const mapped = mapPublicProfileRow(row);
      if (mapped && !deduped.has(mapped.id)) {
        deduped.set(mapped.id, mapped);
      }
    }
    return Array.from(deduped.values());
  } catch {
    return [];
  }
}

export async function fetchPublicLeaderboard(
  limit = 50,
): Promise<PublicPlayerProfile[]> {
  if (!isSupabaseConfigured || !supabase) {
    return [];
  }
  const safeLimit = Math.max(1, Math.min(100, Math.round(limit)));
  const queryLeaderboard = async (fields: string) =>
    supabase!
      .from('public_profiles')
      .select(fields)
      .order('total_xp', { ascending: false })
      .limit(safeLimit);

  let res = await queryLeaderboard(PUBLIC_PLAYER_EXTENDED_FIELDS);
  if (res.error && isMissingColumnError(res.error) && !isMissingRelationError(res.error)) {
    res = await queryLeaderboard(PUBLIC_PLAYER_BASE_FIELDS);
  }

  const rows: SupabaseProfileRow[] | null =
    (res.data as SupabaseProfileRow[] | null) ?? null;
  if (res.error || !Array.isArray(rows)) {
    return [];
  }

  return rows
    .map((row) => mapPublicProfileRow(row))
    .filter((profile): profile is PublicPlayerProfile => profile !== null);
}

async function queryPublicProfileByColumn(
  column: 'username' | 'id',
  value: string,
): Promise<{ row: SupabaseProfileRow | null; error: SupabaseErrorLike | null }> {
  const client = supabase;
  if (!client) {
    return { row: null, error: { message: 'Supabase client is not configured.' } };
  }

  const tryRelation = async (
    relation: 'public_profiles' | 'profiles',
  ): Promise<{ row: SupabaseProfileRow | null; error: SupabaseErrorLike | null }> => {
    const fieldSets = [
      PUBLIC_PLAYER_EXTENDED_FIELDS,
      PUBLIC_PLAYER_BASE_FIELDS,
      PUBLIC_PLAYER_MINIMAL_FIELDS,
    ];
    let lastError: SupabaseErrorLike | null = null;
    for (const fields of fieldSets) {
      const base = client.from(relation).select(fields);
      const res =
        column === 'username'
          ? await base
              .ilike('username', value.replace(/[%_\\]/g, '\\$&'))
              .limit(1)
              .maybeSingle<SupabaseProfileRow>()
          : await base.eq('id', value).maybeSingle<SupabaseProfileRow>();

      if (!res.error) {
        return { row: res.data ?? null, error: null };
      }
      lastError = res.error;
      if (isMissingRelationError(res.error) || isPermissionOrRlsError(res.error)) {
        return { row: null, error: lastError };
      }
      if (!isMissingColumnError(res.error)) {
        break;
      }
    }
    return { row: null, error: lastError };
  };

  let result = await tryRelation('public_profiles');
  if (
    result.error &&
    (isMissingRelationError(result.error) || isPermissionOrRlsError(result.error))
  ) {
    result = await tryRelation('profiles');
  }

  return result;
}

export async function fetchPublicPlayerProfile(lookup: {
  username?: string;
  id?: string;
}): Promise<{ ok: true; player: PublicPlayerProfile | null } | { ok: false; error: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error: 'Player profiles require an active cloud connection.',
    };
  }

  const cleanUsername = (lookup.username ?? '').trim();
  const cleanId = (lookup.id ?? '').trim();

  if (cleanUsername) {
    const { row, error } = await queryPublicProfileByColumn('username', cleanUsername);
    if (error) {
      return {
        ok: false,
        error: formatSupabaseError('Public player lookup failed (public.public_profiles)', error),
      };
    }
    const mapped = mapPublicProfileRow(row);
    if (mapped) {
      return { ok: true, player: mapped };
    }
  }

  const fallbackId =
    cleanId && UUID_PATTERN.test(cleanId)
      ? cleanId
      : !cleanId && cleanUsername && UUID_PATTERN.test(cleanUsername)
        ? cleanUsername
        : '';

  if (fallbackId) {
    const { row, error } = await queryPublicProfileByColumn('id', fallbackId);
    if (error) {
      return {
        ok: false,
        error: formatSupabaseError('Public player lookup failed (public.public_profiles)', error),
      };
    }
    return { ok: true, player: mapPublicProfileRow(row) };
  }

  return { ok: true, player: null };
}
