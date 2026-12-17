import React, { useEffect, useRef } from 'react';
import { PUBLIC_ENV } from '../config/publicEnv';

export type AdPlacement = 'matchday_hub' | 'modes_directory' | 'post_match';
export type AdFormat = 'banner' | 'rectangle' | 'responsive';

interface AdSlotProps {
  placement: AdPlacement;
  slotId?: string;
  format?: AdFormat;
  className?: string;
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

const ADSENSE_CLIENT_ID = PUBLIC_ENV.adsenseClient;

const ENV_SLOT_MAP: Record<AdPlacement, string> = {
  matchday_hub: PUBLIC_ENV.adsenseSlotHub,
  modes_directory: PUBLIC_ENV.adsenseSlotModes,
  post_match: PUBLIC_ENV.adsenseSlotSummary,
};

const FORMAT_DIMENSIONS: Record<
  AdFormat,
  { containerClass: string; adStyle: React.CSSProperties; adsenseFormat: string }
> = {
  banner: {
    containerClass: 'min-h-[112px] sm:min-h-[118px]',
    adStyle: { display: 'block', width: '100%', height: '90px' },
    adsenseFormat: 'horizontal',
  },
  rectangle: {
    containerClass: 'min-h-[274px]',
    adStyle: { display: 'block', width: '100%', height: '250px' },
    adsenseFormat: 'rectangle',
  },
  responsive: {
    containerClass: 'min-h-[118px] sm:min-h-[130px]',
    adStyle: { display: 'block', width: '100%', minHeight: '96px' },
    adsenseFormat: 'auto',
  },
};

let adsenseScriptPromise: Promise<void> | null = null;

function ensureAdsenseScript(clientId: string): Promise<void> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve();
  }
  if (adsenseScriptPromise) {
    return adsenseScriptPromise;
  }

  const existing = document.querySelector<HTMLScriptElement>(
    'script[data-goalline-adsense="true"]',
  );
  if (existing) {
    adsenseScriptPromise = Promise.resolve();
    return adsenseScriptPromise;
  }

  adsenseScriptPromise = new Promise((resolve) => {
    const script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(clientId)}`;
    script.dataset.goallineAdsense = 'true';
    script.onload = () => resolve();
    script.onerror = () => resolve();
    document.head.appendChild(script);
  });

  return adsenseScriptPromise;
}

/**
 * Reusable display ad wrapper prepared for Google AdSense.
 * - Renders nothing when no AdSense client ID or slot ID is configured.
 * - Reserves fixed dimensions when active so Cumulative Layout Shift (CLS) stays 0.
 * - Placed strictly in non-gameplay areas (never overlapping active boards, inputs, or timers).
 */
export const AdSlot: React.FC<AdSlotProps> = ({
  placement,
  slotId,
  format = 'banner',
  className = '',
}) => {
  const resolvedSlotId = (slotId ?? ENV_SLOT_MAP[placement] ?? '').trim();
  const isConfigured =
    /^ca-pub-\d{8,}$/.test(ADSENSE_CLIENT_ID) && /^\d{5,}$/.test(resolvedSlotId);
  const pushedRef = useRef(false);

  useEffect(() => {
    if (!isConfigured || pushedRef.current) return;
    let cancelled = false;

    ensureAdsenseScript(ADSENSE_CLIENT_ID).then(() => {
      if (cancelled || pushedRef.current) return;
      try {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
        pushedRef.current = true;
      } catch {
        // Ignore adblockers or script initialization errors safely
      }
    });

    return () => {
      cancelled = true;
    };
  }, [isConfigured, resolvedSlotId]);

  if (!isConfigured) {
    return null;
  }

  const layout = FORMAT_DIMENSIONS[format];

  return (
    <aside
      aria-label="Advertisement"
      data-ad-placement={placement}
      className={`w-full overflow-hidden rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#131A26]/70 px-3 py-2.5 ${layout.containerClass} ${className}`}
    >
      <div className="mb-1 text-center font-mono text-[10px] uppercase tracking-widest text-[#64748B] select-none">
        Advertisement
      </div>
      <div className="w-full overflow-hidden">
        <ins
          className="adsbygoogle"
          style={layout.adStyle}
          data-ad-client={ADSENSE_CLIENT_ID}
          data-ad-slot={resolvedSlotId}
          data-ad-format={layout.adsenseFormat}
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
};
