import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, LogOut, Sparkles, UserCheck } from 'lucide-react';
import {
  type AuthSession,
  type AuthUser,
  completeInitialUsernameSetup,
} from '../utils/auth';
import { GoalLineBrand } from './GoalLineLogo';

interface ChooseUsernameModalProps {
  isOpen: boolean;
  user: AuthUser | null;
  onCompleted: (session: AuthSession) => void;
  onLogOut: () => void;
}

export const ChooseUsernameModal: React.FC<ChooseUsernameModalProps> = ({
  isOpen,
  user,
  onCompleted,
  onLogOut,
}) => {
  const [username, setUsername] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setUsername('');
    setErrorMsg(null);
    setSubmitting(false);
    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [isOpen, user?.id]);

  if (!isOpen || !user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);

    const trimmed = username.trim();
    if (trimmed.length < 2 || trimmed.length > 24) {
      setErrorMsg('Username must be between 2 and 24 characters.');
      return;
    }
    if (!/^[a-zA-Z0-9_.\- ]+$/.test(trimmed)) {
      setErrorMsg(
        'Username can only contain letters, numbers, spaces, dots, dashes, or underscores.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await completeInitialUsernameSetup({
        userId: user.id,
        username: trimmed,
      });
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }
      onCompleted(res.session);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="goalline-choose-username-title"
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/80 px-3 py-3 sm:px-4 sm:py-6 backdrop-blur-sm overflow-y-auto"
    >
      <div className="my-auto w-full max-w-md max-h-[calc(100dvh-1.5rem)] sm:max-h-[90dvh] overflow-y-auto rounded-xl border border-[rgba(148,163,184,0.22)] bg-[#131A26] p-5 sm:p-7 shadow-[0_28px_70px_-16px_rgba(0,0,0,0.92)] space-y-5">
        <div className="space-y-2">
          <GoalLineBrand size="md" />
          <div className="flex items-center gap-2 pt-1">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#A3E635]/35 bg-[#A3E635]/10 text-[#A3E635] shrink-0">
              <UserCheck className="h-4 w-4" />
            </span>
            <h2
              id="goalline-choose-username-title"
              className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#F8FAFC]"
            >
              Choose your username
            </h2>
          </div>
          <p className="text-xs sm:text-sm leading-relaxed text-[#94A3B8]">
            Welcome to GoalLine! Pick a custom nickname for your profile and player search before
            you kick off.
          </p>
        </div>

        {user.email && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-[rgba(148,163,184,0.16)] bg-[#0B0F17]/75 px-3.5 py-2.5 text-xs">
            <span className="text-[#64748B] shrink-0">Google account</span>
            <span className="truncate font-mono text-[#CBD5E1]">{user.email}</span>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200"
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="choose-username-input"
              className="block text-xs font-medium text-[#CBD5E1]"
            >
              Nickname
            </label>
            <input
              ref={inputRef}
              id="choose-username-input"
              type="text"
              required
              minLength={2}
              maxLength={24}
              autoComplete="username"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="e.g. MatchdayPundit"
              className="w-full rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-3.5 py-2.5 text-base sm:text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#A3E635] focus:outline-none min-h-[44px]"
            />
            <p className="text-[11px] text-[#64748B]">
              2–24 characters. Letters, numbers, spaces, dots, dashes, or underscores.
            </p>
          </div>

          {user.username && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
              <span>Suggestion:</span>
              <button
                type="button"
                onClick={() => {
                  setUsername(user.username);
                  setErrorMsg(null);
                  inputRef.current?.focus();
                }}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-2.5 py-1 font-mono text-xs text-[#E2E8F0] hover:border-[#A3E635]/55 hover:text-[#A3E635] transition-colors cursor-pointer"
              >
                <Sparkles className="h-3 w-3 text-[#A3E635]" />
                <span>{user.username}</span>
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-4 py-3 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] disabled:opacity-60 transition-colors cursor-pointer min-h-[44px]"
          >
            <span>{submitting ? 'Saving Username...' : 'Save Username & Play'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="border-t border-[rgba(148,163,184,0.14)] pt-3 flex items-center justify-between gap-3">
          <span className="text-[11px] text-[#64748B]">
            Signed in with the wrong Google account?
          </span>
          <button
            type="button"
            onClick={onLogOut}
            disabled={submitting}
            className="inline-flex min-h-[44px] items-center gap-1.5 px-2 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Log out</span>
          </button>
        </div>
      </div>
    </div>
  );
};
