import React, { useEffect, useRef, useState } from 'react';
import { Check, ExternalLink, Mail } from 'lucide-react';
import { PUBLIC_ENV } from '../config/publicEnv';
import { DEFAULT_CONTACT_SUBJECT, triggerContactEmail } from '../utils/contactEmail';
import type { SiteInfoPage } from './SiteInfoView';

interface SiteFooterProps {
  onOpenFeedback?: () => void;
  onOpenInfoPage?: (page: SiteInfoPage) => void;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({
  onOpenFeedback,
  onOpenInfoPage,
}) => {
  const [copiedNotice, setCopiedNotice] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleContactClick = async () => {
    if (onOpenInfoPage) {
      onOpenInfoPage('contact');
      return;
    }
    const { copied } = await triggerContactEmail(DEFAULT_CONTACT_SUBJECT);
    if (timerRef.current) clearTimeout(timerRef.current);
    setCopiedNotice(copied);
    if (copied) {
      timerRef.current = setTimeout(() => {
        setCopiedNotice(false);
        timerRef.current = null;
      }, 2600);
    }
  };

  return (
    <footer className="border-t border-[rgba(148,163,184,0.12)] bg-[#0B0F17]/80">
      <div className="mx-auto flex max-w-[1060px] 2xl:max-w-[1220px] flex-wrap items-center justify-between gap-3 sm:gap-4 px-4 py-5 sm:px-8">
        <div className="flex items-center gap-2.5 text-xs text-[#64748B]">
          <span className="font-display font-semibold text-[#94A3B8]">GoalLine</span>
          <span aria-hidden="true">·</span>
          <span>Matchday Football Trivia</span>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-1.5 sm:gap-3"
        >
          {copiedNotice && (
            <span
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-1.5 rounded-md border border-[#A3E635]/40 bg-[#131A26] px-2.5 py-1 text-xs font-medium text-[#A3E635] whitespace-nowrap shrink-0"
            >
              <Check className="h-3.5 w-3.5 shrink-0" />
              <span>Email copied!</span>
            </span>
          )}

          {onOpenInfoPage && (
            <>
              <button
                type="button"
                onClick={() => onOpenInfoPage('about')}
                className="min-h-[44px] px-2.5 py-2 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635] rounded-md"
              >
                About
              </button>
              <button
                type="button"
                onClick={() => onOpenInfoPage('privacy')}
                className="min-h-[44px] px-2.5 py-2 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635] rounded-md"
              >
                Privacy Policy
              </button>
            </>
          )}

          {onOpenFeedback && (
            <button
              type="button"
              onClick={onOpenFeedback}
              className="min-h-[44px] px-2.5 py-2 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635] rounded-md"
            >
              Feedback
            </button>
          )}

          {PUBLIC_ENV.supportUrl && (
            <a
              href={PUBLIC_ENV.supportUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-[#94A3B8] hover:text-[#A3E635] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635] rounded-md"
            >
              <span>Support</span>
              <ExternalLink className="h-3 w-3 shrink-0" />
            </a>
          )}

          <button
            type="button"
            onClick={handleContactClick}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.18)] bg-[#131A26] px-3.5 py-2 text-xs font-medium text-[#CBD5E1] hover:border-[#A3E635]/50 hover:text-[#A3E635] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635]"
          >
            <Mail className="h-3.5 w-3.5 shrink-0" />
            <span>Contact</span>
          </button>
        </nav>
      </div>
    </footer>
  );
};
