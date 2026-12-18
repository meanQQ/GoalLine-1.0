import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  MailCheck,
  UserPlus,
  X,
} from 'lucide-react';
import {
  type AuthSession,
  completePasswordRecovery,
  enterGuestSession,
  logInWithCredentials,
  requestPasswordReset,
  signInWithGoogleOAuth,
  signUpWithProfile,
} from '../utils/auth';
import { GoalLineBrand } from './GoalLineLogo';

interface AuthModalProps {
  isOpen: boolean;
  initialTab?: 'signup' | 'login';
  lockNotice?: string | null;
  allowClose: boolean;
  recoveryUpdateMode?: boolean;
  onAuthenticated: (session: AuthSession) => void;
  onRecoveryComplete?: () => void;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialTab = 'signup',
  lockNotice = null,
  allowClose,
  recoveryUpdateMode = false,
  onAuthenticated,
  onRecoveryComplete,
  onClose,
}) => {
  const [tab, setTab] = useState<'signup' | 'login'>(initialTab);
  const [showGuestWarning, setShowGuestWarning] = useState(false);
  const [showRecoveryView, setShowRecoveryView] = useState(false);

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingConfirmationEmail, setPendingConfirmationEmail] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // Forgot password email request + recovery password update state
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryError, setRecoveryError] = useState<string | null>(null);
  const [recoverySentTo, setRecoverySentTo] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [recoveryUpdateSuccess, setRecoveryUpdateSuccess] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setTab(initialTab);
    setShowGuestWarning(false);
    setShowRecoveryView(false);
    setErrorMsg(null);
    setPendingConfirmationEmail(null);
    setPassword('');
    setRecoveryEmail('');
    setRecoveryError(null);
    setRecoverySentTo(null);
    setNewPassword('');
    setConfirmNewPassword('');
    setShowNewPassword(false);
    setRecoveryUpdateSuccess(false);
    setGoogleLoading(false);
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen || !allowClose) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, allowClose, onClose]);

  if (!isOpen) return null;

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    setPendingConfirmationEmail(null);
    setSubmitting(true);
    try {
      const res = await signUpWithProfile({ username, email, password });
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }
      if (res.needsEmailConfirmation) {
        setPendingConfirmationEmail(res.email ?? email.trim().toLowerCase());
        setPassword('');
        return;
      }
      onAuthenticated(res.session);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await logInWithCredentials({ email: loginEmail, password });
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }
      onAuthenticated(res.session);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenRecovery = () => {
    setErrorMsg(null);
    setPassword('');
    setRecoveryEmail(loginEmail.trim());
    setRecoveryError(null);
    setRecoverySentTo(null);
    setShowRecoveryView(true);
  };

  const handleBackToLogin = () => {
    if (recoveryEmail.trim()) {
      setLoginEmail(recoveryEmail.trim());
    }
    setShowRecoveryView(false);
    setPendingConfirmationEmail(null);
    setTab('login');
    setErrorMsg(null);
    setPassword('');
    setRecoveryError(null);
    setRecoverySentTo(null);
  };

  const handleSendResetEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setRecoveryError(null);
    setSubmitting(true);
    try {
      const res = await requestPasswordReset(recoveryEmail);
      if (!res.ok) {
        setRecoveryError(res.error);
        return;
      }
      setRecoverySentTo(recoveryEmail.trim().toLowerCase());
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateRecoveredPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setRecoveryError(null);

    if (newPassword.length < 6) {
      setRecoveryError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setRecoveryError('Passwords do not match. Please re-enter them.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await completePasswordRecovery(newPassword);
      if (!res.ok) {
        setRecoveryError(res.error);
        return;
      }
      setRecoveryUpdateSuccess(true);
      setNewPassword('');
      setConfirmNewPassword('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleContinueAsGuest = () => {
    const guestSession = enterGuestSession();
    onAuthenticated(guestSession);
    onClose();
  };

  const handleGoogleSignIn = async () => {
    if (submitting || googleLoading) return;
    setErrorMsg(null);
    setGoogleLoading(true);
    try {
      const res = await signInWithGoogleOAuth();
      if (!res.ok) {
        setErrorMsg(res.error);
        setGoogleLoading(false);
      }
    } catch {
      setErrorMsg('Unable to start Google sign-in right now. Please try again.');
      setGoogleLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="goalline-auth-title"
      onClick={(e) => {
        if (allowClose && e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/80 px-3 py-3 sm:px-4 sm:py-6 backdrop-blur-sm overflow-y-auto"
    >
      <div className="my-auto w-full max-w-md max-h-[calc(100dvh-1.5rem)] sm:max-h-[90dvh] overflow-y-auto rounded-xl border border-[rgba(148,163,184,0.22)] bg-[#131A26] p-5 sm:p-7 shadow-[0_28px_70px_-16px_rgba(0,0,0,0.92)] space-y-4 sm:space-y-5">
        {/* Top Bar */}
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <GoalLineBrand size="md" />
            <h2
              id="goalline-auth-title"
              className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#F8FAFC] pt-1"
            >
              {recoveryUpdateMode
                ? 'Set New Password'
                : showGuestWarning
                  ? 'Continue in Guest Mode?'
                  : showRecoveryView
                    ? 'Reset Password'
                    : pendingConfirmationEmail
                      ? 'Confirm Your Email'
                      : tab === 'signup'
                        ? 'Create Your Free Account'
                        : 'Welcome Back'}
            </h2>
          </div>

          {allowClose && !recoveryUpdateMode && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sign in dialog"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[rgba(148,163,184,0.2)] bg-[#0B0F17] text-[#94A3B8] hover:border-[#A3E635]/50 hover:text-[#F8FAFC] transition-colors cursor-pointer shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {lockNotice &&
          !showGuestWarning &&
          !showRecoveryView &&
          !pendingConfirmationEmail &&
          !recoveryUpdateMode && (
            <div className="flex items-start gap-2.5 rounded-lg border border-[#A3E635]/35 bg-[#A3E635]/10 px-3.5 py-2.5 text-xs leading-relaxed text-[#E2E8F0]">
              <Lock className="h-4 w-4 text-[#A3E635] shrink-0 mt-0.5" />
              <span>{lockNotice}</span>
            </div>
          )}

        {recoveryUpdateMode ? (
          <div className="space-y-4">
            {recoveryUpdateSuccess ? (
              <div className="space-y-4">
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-lg border border-emerald-400/35 bg-emerald-500/10 px-3.5 py-3 text-xs sm:text-sm leading-relaxed text-emerald-100"
                >
                  <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0 mt-0.5" />
                  <span>Password updated successfully. You are signed in and ready to play.</span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onRecoveryComplete?.();
                    onClose();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-4 py-3 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px]"
                >
                  <span>Continue to GoalLine</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <form onSubmit={handleUpdateRecoveredPassword} className="space-y-3.5">
                {recoveryError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200"
                  >
                    {recoveryError}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-update-new-password"
                    className="block text-xs font-medium text-[#CBD5E1]"
                  >
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      id="auth-update-new-password"
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] py-2.5 pl-3.5 pr-11 text-base sm:text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#A3E635] focus:outline-none min-h-[44px]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-0 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center text-[#64748B] hover:text-[#F8FAFC] cursor-pointer"
                    >
                      {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-update-confirm-password"
                    className="block text-xs font-medium text-[#CBD5E1]"
                  >
                    Confirm New Password
                  </label>
                  <input
                    id="auth-update-confirm-password"
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="Repeat new password"
                    className="w-full rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-3.5 py-2.5 text-base sm:text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#A3E635] focus:outline-none min-h-[44px]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-4 py-3 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] disabled:opacity-60 transition-colors cursor-pointer min-h-[44px]"
                >
                  <span>{submitting ? 'Saving Password...' : 'Update Password'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}
          </div>
        ) : showGuestWarning ? (
          <div className="space-y-5">
            <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-200">
                <AlertTriangle className="h-4 w-4 text-amber-300 shrink-0" />
                <span>Before you play as a Guest</span>
              </div>

              <ul className="space-y-2 text-xs sm:text-sm leading-relaxed text-[#E2E8F0] list-disc pl-5">
                <li>
                  Your match progress, history, and career stats are stored for this visit only
                  and <strong className="text-[#F8FAFC]">will reset when leaving or refreshing</strong>{' '}
                  the site.
                </li>
                <li>
                  Daily once-per-day challenges (<strong>Mystery Player</strong>,{' '}
                  <strong>Transfer Chain</strong>, <strong>Club Trail</strong>, and{' '}
                  <strong>Career Trail</strong>) are <strong className="text-amber-200">locked for guests</strong> and require a free account.
                </li>
                <li>
                  <strong>Daily Quiz</strong> (once per day) and all Unlimited modes are available
                  immediately.
                </li>
              </ul>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowGuestWarning(false);
                  setTab('signup');
                  setErrorMsg(null);
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-4 py-3 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px]"
              >
                <UserPlus className="h-4 w-4" />
                <span>Create Account</span>
              </button>

              <button
                type="button"
                onClick={handleContinueAsGuest}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg border border-[rgba(148,163,184,0.28)] bg-[#0B0F17] px-4 py-3 text-sm font-semibold text-[#F8FAFC] hover:border-[#A3E635]/55 transition-colors cursor-pointer min-h-[44px]"
              >
                <span>Continue as Guest</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : pendingConfirmationEmail ? (
          <div className="space-y-4">
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-4 text-xs sm:text-sm leading-relaxed text-emerald-100"
            >
              <MailCheck className="h-5 w-5 text-emerald-300 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold text-[#F8FAFC]">Check your inbox to verify</p>
                <p>
                  We sent a confirmation link to{' '}
                  <span className="font-mono text-emerald-200">{pendingConfirmationEmail}</span>.
                  Once confirmed, come back and log in.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setLoginEmail(pendingConfirmationEmail);
                setPendingConfirmationEmail(null);
                setTab('login');
                setErrorMsg(null);
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-4 py-3 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px]"
            >
              <LogIn className="h-4 w-4" />
              <span>Go to Log In</span>
            </button>
          </div>
        ) : showRecoveryView ? (
          <div className="space-y-4">
            <p className="text-xs sm:text-sm leading-relaxed text-[#94A3B8]">
              Enter the email address for your GoalLine account and we&apos;ll send you a password
              reset link.
            </p>

            {recoveryError && (
              <div
                role="alert"
                className="rounded-lg border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200"
              >
                {recoveryError}
              </div>
            )}

            {recoverySentTo ? (
              <div className="space-y-4">
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-lg border border-emerald-400/35 bg-emerald-500/10 px-3.5 py-3 text-xs sm:text-sm leading-relaxed text-emerald-100"
                >
                  <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0 mt-0.5" />
                  <span>
                    If an account exists for{' '}
                    <span className="font-mono text-emerald-200">{recoverySentTo}</span>, a password
                    reset email is on its way.
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleBackToLogin}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-4 py-3 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to Log In</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleSendResetEmail} className="space-y-3.5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-recovery-email"
                    className="block text-xs font-medium text-[#CBD5E1]"
                  >
                    Email
                  </label>
                  <input
                    id="auth-recovery-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={recoveryEmail}
                    onChange={(e) => {
                      setRecoveryEmail(e.target.value);
                      if (recoveryError) setRecoveryError(null);
                    }}
                    placeholder="you@example.com"
                    className="w-full rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-3.5 py-2.5 text-base sm:text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#A3E635] focus:outline-none min-h-[44px]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-4 py-3 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] disabled:opacity-60 transition-colors cursor-pointer min-h-[44px]"
                >
                  <span>{submitting ? 'Sending Reset Link...' : 'Send Reset Email'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={handleBackToLogin}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#0B0F17] px-4 py-2.5 text-sm font-semibold text-[#E2E8F0] hover:border-[#A3E635]/55 hover:text-[#F8FAFC] transition-colors cursor-pointer min-h-[44px]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to Log In</span>
                </button>
              </form>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Sign Up / Log In Tab Switcher */}
            <div
              role="tablist"
              aria-label="Account options"
              className="grid grid-cols-2 gap-1.5 rounded-lg border border-[rgba(148,163,184,0.16)] bg-[#0B0F17] p-1"
            >
              <button
                role="tab"
                type="button"
                aria-selected={tab === 'signup'}
                onClick={() => {
                  setTab('signup');
                  setErrorMsg(null);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer min-h-[44px] ${
                  tab === 'signup'
                    ? 'bg-[#A3E635] text-[#0B0F17]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Sign Up</span>
              </button>

              <button
                role="tab"
                type="button"
                aria-selected={tab === 'login'}
                onClick={() => {
                  setTab('login');
                  setErrorMsg(null);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer min-h-[44px] ${
                  tab === 'login'
                    ? 'bg-[#A3E635] text-[#0B0F17]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Log In</span>
              </button>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-lg border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200"
              >
                {errorMsg}
              </div>
            )}

            {tab === 'signup' ? (
              <form onSubmit={handleSignUpSubmit} className="space-y-3.5">
                <div className="space-y-1.5">
                  <label htmlFor="auth-signup-username" className="block text-xs font-medium text-[#CBD5E1]">
                    Username
                  </label>
                  <input
                    id="auth-signup-username"
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. MatchdayPundit"
                    className="w-full rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-3.5 py-2.5 text-base sm:text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#A3E635] focus:outline-none min-h-[44px]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="auth-signup-email" className="block text-xs font-medium text-[#CBD5E1]">
                    Email
                  </label>
                  <input
                    id="auth-signup-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-3.5 py-2.5 text-base sm:text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#A3E635] focus:outline-none min-h-[44px]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="auth-signup-password" className="block text-xs font-medium text-[#CBD5E1]">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="auth-signup-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] py-2.5 pl-3.5 pr-11 text-base sm:text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#A3E635] focus:outline-none min-h-[44px]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-0 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center text-[#64748B] hover:text-[#F8FAFC] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-4 py-3 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] disabled:opacity-60 transition-colors cursor-pointer min-h-[44px]"
                >
                  <span>{submitting ? 'Creating Account...' : 'Create Free Account'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleLogInSubmit} className="space-y-3.5">
                <div className="space-y-1.5">
                  <label htmlFor="auth-login-email" className="block text-xs font-medium text-[#CBD5E1]">
                    Email
                  </label>
                  <input
                    id="auth-login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-3.5 py-2.5 text-base sm:text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#A3E635] focus:outline-none min-h-[44px]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="auth-login-password" className="block text-xs font-medium text-[#CBD5E1]">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="auth-login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] py-2.5 pl-3.5 pr-11 text-base sm:text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#A3E635] focus:outline-none min-h-[44px]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-0 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center text-[#64748B] hover:text-[#F8FAFC] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleOpenRecovery}
                      className="inline-flex min-h-[44px] items-center px-1 text-xs font-medium text-[#A3E635] hover:text-[#BEF264] hover:underline underline-offset-4 transition-colors cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-4 py-3 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] disabled:opacity-60 transition-colors cursor-pointer min-h-[44px]"
                >
                  <span>{submitting ? 'Signing In...' : 'Log In'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-[rgba(148,163,184,0.14)]" />
              <span className="mx-3 shrink text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                or
              </span>
              <div className="flex-grow border-t border-[rgba(148,163,184,0.14)]" />
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={submitting || googleLoading}
                className="w-full inline-flex items-center justify-center gap-2.5 rounded-lg border border-[rgba(148,163,184,0.28)] bg-[#F8FAFC] px-4 py-3 text-sm font-semibold text-[#0B0F17] hover:bg-white disabled:opacity-60 transition-colors cursor-pointer min-h-[44px]"
              >
                <svg
                  className="h-4 w-4 shrink-0"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>{googleLoading ? 'Redirecting to Google...' : 'Continue with Google'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowGuestWarning(true)}
                disabled={submitting || googleLoading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#0B0F17] px-4 py-3 text-sm font-semibold text-[#E2E8F0] hover:border-[#A3E635]/55 hover:text-[#F8FAFC] disabled:opacity-60 transition-colors cursor-pointer min-h-[44px]"
              >
                <span>Play as Guest</span>
              </button>
            </div>

            <p className="text-center text-[11px] leading-relaxed text-[#94A3B8]">
              Free accounts sync your profile, XP, match history, and unlock all daily challenges across devices.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
