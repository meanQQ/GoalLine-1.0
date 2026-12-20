/**
 * Configuration for GoalLine's structured JSON Player Lookup (llmPlayerLookup.ts).
 *
 * Security boundary:
 * All AI provider credentials stay strictly on the server (process.env.GEMINI_API_KEY)
 * behind GoalLine's /api/player/lookup proxy route. Never expose LLM API keys via
 * VITE_-prefixed browser environment variables.
 *
 * Responses are cached in localStorage for 7 days per player (604,800,000 ms),
 * and any network error, timeout, or invalid JSON smoothly falls back to the verified
 * local 2026 baseline dataset.
 */
export const LLM_LOOKUP_CONFIG = {
  /** Always route lookups through GoalLine's server-side /api/player/lookup Gemini proxy. */
  useServerProxyFallback: true,

  /** Target football season/year context sent in structured JSON lookup prompts. */
  targetYear: 2026,

  /** 7-day cache TTL per player in milliseconds (7 * 24 * 60 * 60 * 1000). */
  cacheTtlMs: 604_800_000,

  /** Maximum client wait before falling back seamlessly to local baseline data. */
  requestTimeoutMs: 7_500,

  /** Daily client cap across lazy per-player lookups to protect quota. */
  maxDailyNetworkLookups: 40,
} as const;
