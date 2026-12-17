function readPublicEnv(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function sanitizeHttpUrl(value: string): string {
  if (!value) return '';
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
      ? parsed.toString()
      : '';
  } catch {
    return '';
  }
}

export const PUBLIC_ENV = {
  adsenseClient: readPublicEnv(import.meta.env.VITE_ADSENSE_CLIENT),
  adsenseSlotHub: readPublicEnv(import.meta.env.VITE_ADSENSE_SLOT_HUB),
  adsenseSlotModes: readPublicEnv(import.meta.env.VITE_ADSENSE_SLOT_MODES),
  adsenseSlotSummary: readPublicEnv(import.meta.env.VITE_ADSENSE_SLOT_SUMMARY),
  supportUrl: sanitizeHttpUrl(readPublicEnv(import.meta.env.VITE_SUPPORT_URL)),
} as const;
