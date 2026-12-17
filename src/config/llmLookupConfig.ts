/**
 * Configuration for GoalLine's structured JSON LLM Player Lookup (llmPlayerLookup.ts).
 *
 * How to configure an external LLM provider (OpenAI-compatible / custom JSON endpoint):
 * 1. Set `endpointUrl` to your chat-completions / responses endpoint
 *    (e.g., "https://api.openai.com/v1/chat/completions" or your proxy URL).
 * 2. Paste your API key into `apiKey` (or pass VITE_LLM_PLAYER_API_KEY in env).
 * 3. Leave `endpointUrl` / `apiKey` empty to automatically use GoalLine's built-in
 *    server-side Gemini endpoint (/api/player/lookup) with Google Search grounding.
 *
 * Note: Responses are cached in localStorage for 7 days per player (604,800,000 ms),
 * and any network error, timeout, or invalid JSON smoothly falls back to the verified
 * local 2026 baseline dataset.
 */
export const LLM_LOOKUP_CONFIG = {
  /** Custom OpenAI-compatible or REST JSON LLM endpoint URL (optional placeholder). */
  endpointUrl: (import.meta.env?.VITE_LLM_PLAYER_ENDPOINT as string | undefined)?.trim() || '',

  /** API key for the custom external LLM endpoint above (optional placeholder). */
  apiKey: (import.meta.env?.VITE_LLM_PLAYER_API_KEY as string | undefined)?.trim() || '',

  /** Model identifier passed when calling the external endpoint (or informational tag). */
  model:
    (import.meta.env?.VITE_LLM_PLAYER_MODEL as string | undefined)?.trim() ||
    'gpt-4o-mini-search-preview',

  /** Fall back to GoalLine's server-side /api/player/lookup Gemini grounded route when no external endpoint is configured. */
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
