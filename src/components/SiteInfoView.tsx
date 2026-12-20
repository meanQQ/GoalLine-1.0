import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Info,
  Mail,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react';
import { PUBLIC_ENV } from '../config/publicEnv';
import { SHARED_PLAYERS_DATASET_META, SHARED_PLAYERS_POOL } from '../data/players';
import {
  CONTACT_EMAIL,
  DEFAULT_CONTACT_SUBJECT,
  triggerContactEmail,
} from '../utils/contactEmail';

export type SiteInfoPage = 'about' | 'privacy' | 'contact';

interface SiteInfoViewProps {
  page: SiteInfoPage;
  onChangePage: (page: SiteInfoPage) => void;
  onOpenFeedback: () => void;
  onBackHome: () => void;
}

const TABS: Array<{
  id: SiteInfoPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'about', label: 'About', icon: Info },
  { id: 'privacy', label: 'Privacy Policy', icon: ShieldCheck },
  { id: 'contact', label: 'Contact', icon: Mail },
];

export const SiteInfoView: React.FC<SiteInfoViewProps> = ({
  page,
  onChangePage,
  onOpenFeedback,
  onBackHome,
}) => {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 2400);
    } catch {
      const result = await triggerContactEmail(DEFAULT_CONTACT_SUBJECT);
      if (result.copied) {
        setCopied(true);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setCopied(false), 2400);
      }
    }
  };

  return (
    <main className="mx-auto max-w-[860px] px-4 pb-16 pt-5 sm:px-8 sm:pt-9 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#A3E635] transition-colors cursor-pointer mb-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Matchday Hub</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC]">
            {page === 'about'
              ? 'About GoalLine'
              : page === 'privacy'
                ? 'Privacy Policy'
                : 'Contact & Support'}
          </h1>
          <p className="text-sm text-[#94A3B8]">
            {page === 'about'
              ? 'Independent football trivia, tactical recall, and daily matchday challenges.'
              : page === 'privacy'
                ? 'How GoalLine handles guest play, accounts, local browser data, analytics, ads, and security.'
                : 'Get in touch with the GoalLine editorial and support desk.'}
          </p>
        </div>

        <nav
          aria-label="Site information pages"
          className="flex w-full sm:w-auto flex-wrap items-center gap-1.5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#131A26] p-1"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = page === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangePage(tab.id)}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer min-h-[44px] whitespace-nowrap ${
                  active
                    ? 'bg-[#A3E635] text-[#0B0F17]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {page === 'about' && (
        <section className="rounded-xl border border-[rgba(148,163,184,0.18)] bg-[#131A26] p-4 sm:p-8 space-y-6">
          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
              What GoalLine Is
            </h2>
            <p className="text-sm leading-relaxed text-[#CBD5E1]">
              GoalLine is a fast-paced football trivia web app built for supporters who enjoy
              testing recall across modern squads, transfer histories, timelines, and matchday
              records. Every mode is designed for instant play with zero sign-up walls.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#0B0F17] p-4 space-y-1.5">
              <div className="font-mono text-xs uppercase tracking-wider text-[#A3E635]">
                Core Challenge Modes
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-[#94A3B8]">
                Includes Daily Quiz, Rare Call, Chronology, True or False, Club Trail, Career
                Trail, Mystery Player, Transfer Chain, and Higher or Lower (Stats, Off-Pitch,
                and Transfers).
              </p>
            </div>

            <div className="rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#0B0F17] p-4 space-y-1.5">
              <div className="font-mono text-xs uppercase tracking-wider text-[#A3E635]">
                Squad &amp; Stat Baseline
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-[#94A3B8]">
                Powered by our {SHARED_PLAYERS_POOL.length}-player active &amp; free-agent
                baseline ({SHARED_PLAYERS_DATASET_META.snapshotLabel}), counting official senior
                club and senior international trophies only.
              </p>
            </div>
          </div>

          <div className="border-t border-[rgba(148,163,184,0.12)] pt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#94A3B8]">
              Spot an outdated transfer or stat? Let us know anytime.
            </span>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onOpenFeedback}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#A3E635] px-4 py-2 text-xs font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px]"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Send Feedback</span>
              </button>
              <button
                type="button"
                onClick={() => onChangePage('contact')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:border-[#A3E635]/50 transition-colors cursor-pointer min-h-[44px]"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>Contact Info</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {page === 'privacy' && (
        <section className="rounded-xl border border-[rgba(148,163,184,0.18)] bg-[#131A26] p-4 sm:p-8 space-y-6 text-sm leading-relaxed text-[#CBD5E1]">
          <div className="space-y-2 border-b border-[rgba(148,163,184,0.12)] pb-4">
            <div className="font-mono text-xs text-[#A3E635]">
              Last updated: 2026-12-20
            </div>
            <p className="text-sm text-[#94A3B8]">
              GoalLine respects your privacy. This policy explains how guest play, optional
              accounts, local browser storage, analytics, advertising, and security controls work
              across the platform.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-base font-bold text-[#F8FAFC]">
              1. Overview &amp; Guest Play
            </h2>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              All trivia modes (including Rare Call, True or False, Daily Quiz, and archives) can
              be played in guest mode without creating an account. Optional account
              registration and login are supported for cloud profiles, leaderboards, and
              cross-device progress.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-base font-bold text-[#F8FAFC]">
              2. Accounts, Profiles &amp; Data Separation (Supabase)
            </h2>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              When registered, account data is split into private profile data (such as your email
              address, accessible only to the account owner via{' '}
              <code className="font-mono text-[#CBD5E1]">auth.uid()</code> with Row Level
              Security) and public profile data (username, verified badges such as &ldquo;The
              KING&rdquo;, stats, and leaderboard fields served from{' '}
              <code className="font-mono text-[#CBD5E1]">public_profiles</code>). Sensitive
              verification flags (such as{' '}
              <code className="font-mono text-[#CBD5E1]">is_verified</code>) are protected
              server-side and cannot be self-assigned by clients.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-base font-bold text-[#F8FAFC]">
              3. Local Browser Storage
            </h2>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              GoalLine stores recent match history, personal best scores, daily challenge status,
              audio mixer channel settings (master, SFX, ambience), and active UI state locally in{' '}
              <code className="font-mono text-[#CBD5E1]">localStorage</code>. You can clear this
              data anytime in your browser settings.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-base font-bold text-[#F8FAFC]">
              4. Analytics &amp; Performance (GA4)
            </h2>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              GoalLine uses Google Analytics 4 (
              <code className="font-mono text-[#CBD5E1]">G-WXV44PGBFG</code>) and hosting/edge
              telemetry (Vercel) to measure page views, mode usage, and reliability.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-base font-bold text-[#F8FAFC]">
              5. Feedback, Bug Reports &amp; Question Submissions
            </h2>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              When you voluntarily submit a bug report, feature suggestion, or trivia question, the
              submitted text, active mode, and optional account or contact information are
              processed to review and maintain the game. Please avoid sharing sensitive personal
              data in feedback submissions.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-base font-bold text-[#F8FAFC]">
              6. Advertising &amp; Third-Party Cookies
            </h2>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              GoalLine may display non-gameplay ads (such as Google AdSense) where enabled.
              Third-party vendors may use cookies or similar technologies for ad delivery and
              measurement.
            </p>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              You can manage ad preferences anytime through Google&apos;s{' '}
              <a
                href="https://adssettings.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#A3E635] underline underline-offset-2 hover:text-[#BEF264]"
              >
                Ads Settings
              </a>{' '}
              or via{' '}
              <a
                href="https://www.aboutads.info/choices/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#A3E635] underline underline-offset-2 hover:text-[#BEF264]"
              >
                aboutads.info
              </a>
              .
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-base font-bold text-[#F8FAFC]">
              7. Future Payments &amp; Card Security (Stripe)
            </h2>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              GoalLine does not store, process, or log raw credit/debit card numbers or CVV codes
              on its servers or databases. Any future paid features or donations will use hosted
              PCI-compliant checkout (such as Stripe) with server-side webhook signature
              verification and idempotency.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-base font-bold text-[#F8FAFC]">
              8. Security Controls &amp; Retention
            </h2>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              GoalLine enforces transport encryption (HTTPS/HSTS), hardened security headers (
              <code className="font-mono text-[#CBD5E1]">X-Content-Type-Options</code>,{' '}
              <code className="font-mono text-[#CBD5E1]">X-Frame-Options</code>,{' '}
              <code className="font-mono text-[#CBD5E1]">Referrer-Policy</code>), strict Row Level
              Security policies, and server-only secret keys (
              <code className="font-mono text-[#CBD5E1]">STRIPE_SECRET_KEY</code>,{' '}
              <code className="font-mono text-[#CBD5E1]">STRIPE_WEBHOOK_SECRET</code>,{' '}
              <code className="font-mono text-[#CBD5E1]">SUPABASE_SERVICE_ROLE_KEY</code> are
              never exposed in <code className="font-mono text-[#CBD5E1]">VITE_*</code> client
              bundles). Data is retained only as long as needed for gameplay, account operation,
              abuse prevention, or legal obligations.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-base font-bold text-[#F8FAFC]">
              9. Your Rights &amp; Contact
            </h2>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              You can request access, correction, export, or deletion of your account data at any
              time. Contact:{' '}
              <button
                type="button"
                onClick={() => onChangePage('contact')}
                className="text-[#A3E635] underline underline-offset-2 hover:text-[#BEF264] cursor-pointer"
              >
                {CONTACT_EMAIL}
              </button>
              .
            </p>
          </div>
        </section>
      )}

      {page === 'contact' && (
        <section className="rounded-xl border border-[rgba(148,163,184,0.18)] bg-[#131A26] p-4 sm:p-8 space-y-6">
          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
              Direct Email &amp; Touchline Desk
            </h2>
            <p className="text-sm leading-relaxed text-[#94A3B8]">
              Whether you want to report a player transfer update, ask a licensing or ad-partnership
              question, or reach out about privacy, you can contact GoalLine directly via email or
              submit feedback in-app.
            </p>
          </div>

          <div className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B0F17] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                Official Contact Email
              </div>
              <div className="font-mono text-base sm:text-lg font-semibold text-[#F8FAFC] select-all break-all sm:break-normal">
                {CONTACT_EMAIL}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#131A26] px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:border-[#A3E635]/55 hover:text-[#A3E635] transition-colors cursor-pointer min-h-[44px]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#A3E635]" />
                    <span className="text-[#A3E635]">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Address</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => triggerContactEmail(DEFAULT_CONTACT_SUBJECT)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#A3E635] px-4 py-2 text-xs font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px]"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>Open Email Client</span>
              </button>
            </div>
          </div>

          <div className="border-t border-[rgba(148,163,184,0.12)] pt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#94A3B8]">
              Want to suggest a football trivia question or flag a bug immediately?
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              {PUBLIC_ENV.supportUrl && (
                <a
                  href={PUBLIC_ENV.supportUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-4 py-2 text-xs font-semibold text-[#CBD5E1] hover:border-[#A3E635]/50 hover:text-[#A3E635] transition-colors min-h-[44px]"
                >
                  <span>Support GoalLine</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              <button
                type="button"
                onClick={onOpenFeedback}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-4 py-2 text-xs font-semibold text-[#CBD5E1] hover:border-[#A3E635]/50 hover:text-[#A3E635] transition-colors cursor-pointer min-h-[44px]"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Open Feedback Form</span>
              </button>
            </div>
          </div>
        </section>
      )}
    </main>
  );
};
