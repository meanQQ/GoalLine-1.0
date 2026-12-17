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
                ? 'How GoalLine handles local browser data, feedback submissions, and advertising cookies.'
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
              Last updated: {SHARED_PLAYERS_DATASET_META.lastVerifiedDate}
            </div>
            <p className="text-sm text-[#94A3B8]">
              GoalLine respects your privacy. No account registration is required to play any trivia
              mode on this site.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-base font-bold text-[#F8FAFC]">
              1. Local Browser Storage
            </h2>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              GoalLine stores your recent match history, personal best scores, daily challenge
              completion status, and sound preferences locally inside your browser&apos;s{' '}
              <code className="font-mono text-[#CBD5E1]">localStorage</code>. This data stays on
              your device and can be cleared anytime from your browser settings or Career page.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-base font-bold text-[#F8FAFC]">
              2. Feedback &amp; Error Reports
            </h2>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              When you voluntarily submit a bug report, feature suggestion, or trivia question
              submission, only the message text and active game mode label you enter are sent to our
              support desk so we can review and fix issues. Please avoid sharing sensitive personal
              details in feedback forms.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-base font-bold text-[#F8FAFC]">
              3. Advertising &amp; Third-Party Cookies
            </h2>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              GoalLine is structured to support third-party display advertising networks such as
              Google AdSense in non-gameplay page areas. When enabled, third-party vendors,
              including Google, may use cookies or similar technologies to serve ads based on a
              user&apos;s prior visits to this website or other websites.
            </p>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              You can manage or opt out of personalized advertising anytime through Google&apos;s{' '}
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
              4. Contact Regarding Privacy
            </h2>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              For questions about this Privacy Policy or data handling on GoalLine, contact us at{' '}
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
