/**
 * Future Card Payments Architecture Skeleton (Stripe Checkout + Webhooks)
 *
 * Security Rules (Non-Negotiable):
 *   1. ZERO card numbers, CVV, or expiry dates ever touch GoalLine's frontend,
 *      API payloads, logs, or database. Use Stripe-hosted Checkout Sessions.
 *   2. Keep STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, and SUPABASE_SERVICE_ROLE_KEY
 *      strictly in server-side env vars (never prefixed with VITE_).
 *   3. Never trust prices, amounts, plan names, or user IDs sent from the browser:
 *      - Authenticate the caller with their verified Supabase JWT.
 *      - Map plan keys to an explicit server-side Stripe Price ID allowlist.
 *      - Validate success_url / cancel_url against allowed application origins.
 *   4. Webhook handling MUST:
 *      - Receive the unparsed RAW request body (`express.raw({ type: 'application/json' })`)
 *        mounted BEFORE `express.json()`.
 *      - Verify the `Stripe-Signature` header using `stripe.webhooks.constructEvent(...)`
 *        (timing-safe HMAC-SHA256 verification).
 *      - Enforce idempotency by inserting `event.id` into `public.stripe_webhook_events`
 *        (UNIQUE primary key) before mutating entitlements.
 *      - Return HTTP 200 quickly once verified & recorded; log only non-sensitive metadata.
 *
 * Activation Checklist (when enabling paid plans):
 *   1. Install `stripe` server dependency (`npm install stripe`).
 *   2. Uncomment the billing tables in `supabase/migrations/20261220_security_rls_hardening.sql`.
 *   3. Set server-side env vars: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET,
 *      STRIPE_PRICE_ID_PRO_MONTHLY, SUPABASE_SERVICE_ROLE_KEY.
 *   4. Mount `/api/billing/webhook` with `express.raw` BEFORE `express.json()` in `server.ts`,
 *      and `/api/billing/create-checkout-session` AFTER auth verification middleware.
 */

import crypto from 'crypto';
import type { Request, Response } from 'express';

const ALLOWED_PLAN_PRICE_ENV: Record<string, () => string> = {
  pro_monthly: () => (process.env.STRIPE_PRICE_ID_PRO_MONTHLY || '').trim(),
};

const ALLOWED_REDIRECT_ORIGINS = new Set<string>([
  'https://playgoalline.vercel.app',
  ...(process.env.APP_URL ? [process.env.APP_URL.replace(/\/+$/, '')] : []),
]);

function isAllowedRedirectUrl(candidate: unknown): candidate is string {
  if (typeof candidate !== 'string' || !candidate.trim()) return false;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost') return false;
    return ALLOWED_REDIRECT_ORIGINS.has(parsed.origin);
  } catch {
    return false;
  }
}

/**
 * Reference timing-safe HMAC-SHA256 signature verification helper illustrating
 * what `stripe.webhooks.constructEvent(rawBody, sigHeader, secret)` performs.
 * Prefer the official Stripe SDK `constructEvent` in production.
 */
export function verifyStripeWebhookSignature(
  rawBody: Buffer,
  signatureHeader: string | undefined,
  webhookSecret: string,
  toleranceSeconds = 300,
): boolean {
  if (!signatureHeader || !webhookSecret) return false;

  const parts = Object.fromEntries(
    signatureHeader.split(',').map((pair) => {
      const idx = pair.indexOf('=');
      return idx === -1 ? [pair.trim(), ''] : [pair.slice(0, idx).trim(), pair.slice(idx + 1).trim()];
    }),
  );

  const timestamp = Number(parts.t);
  const v1Signature = parts.v1;
  if (!Number.isFinite(timestamp) || !v1Signature) return false;

  // Reject replayed webhook payloads outside the tolerance window
  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - timestamp) > toleranceSeconds) return false;

  const signedPayload = `${timestamp}.${rawBody.toString('utf8')}`;
  const expectedHex = crypto
    .createHmac('sha256', webhookSecret)
    .update(signedPayload, 'utf8')
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const providedBuf = Buffer.from(v1Signature, 'hex');
  if (expectedBuf.length !== providedBuf.length) return false;

  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

/**
 * POST /api/billing/create-checkout-session (skeleton — not mounted yet)
 */
export async function createCheckoutSessionSkeleton(req: Request, res: Response): Promise<void> {
  const stripeSecret = (process.env.STRIPE_SECRET_KEY || '').trim();
  if (!stripeSecret) {
    res.status(503).json({ error: 'Billing is not configured yet.' });
    return;
  }

  // 1. Verify caller identity via Supabase JWT in Authorization: Bearer <token>
  //    (Never trust req.body.userId from the client.)
  const authHeader = req.headers.authorization ?? '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  // 2. Resolve authoritative Stripe Price ID from server allowlist
  const planKey = typeof req.body?.plan === 'string' ? req.body.plan : '';
  const priceResolver = ALLOWED_PLAN_PRICE_ENV[planKey];
  const priceId = priceResolver ? priceResolver() : '';
  if (!priceId) {
    res.status(400).json({ error: 'Invalid or unavailable billing plan.' });
    return;
  }

  // 3. Validate redirect URLs strictly against explicit origin allowlist
  const successUrl = req.body?.successUrl;
  const cancelUrl = req.body?.cancelUrl;
  if (!isAllowedRedirectUrl(successUrl) || !isAllowedRedirectUrl(cancelUrl)) {
    res.status(400).json({ error: 'Invalid redirect URL.' });
    return;
  }

  // 4. With the `stripe` SDK installed:
  //    const verifiedUser = await verifySupabaseJwt(authHeader.slice(7));
  //    const session = await stripe.checkout.sessions.create({
  //      mode: 'subscription',
  //      line_items: [{ price: priceId, quantity: 1 }],
  //      client_reference_id: verifiedUser.id,
  //      metadata: { user_id: verifiedUser.id, plan: planKey },
  //      success_url: successUrl,
  //      cancel_url: cancelUrl,
  //    });
  //    res.json({ url: session.url });

  res.status(501).json({ error: 'Checkout handler skeleton is not enabled yet.' });
}

/**
 * POST /api/billing/webhook (skeleton — mount with express.raw BEFORE express.json)
 */
export async function stripeWebhookSkeleton(req: Request, res: Response): Promise<void> {
  const webhookSecret = (process.env.STRIPE_WEBHOOK_SECRET || '').trim();
  const signature = req.headers['stripe-signature'];
  const rawBody = req.body;

  if (!webhookSecret || !Buffer.isBuffer(rawBody) || typeof signature !== 'string') {
    res.status(400).json({ error: 'Missing webhook configuration, raw body, or signature.' });
    return;
  }

  // 1. Verify HMAC-SHA256 signature & timestamp tolerance (use stripe.webhooks.constructEvent in prod)
  const isValid = verifyStripeWebhookSignature(rawBody, signature, webhookSecret);
  if (!isValid) {
    res.status(400).json({ error: 'Invalid webhook signature.' });
    return;
  }

  // 2. Parse event strictly after signature verification
  let event: { id?: string; type?: string; data?: { object?: Record<string, unknown> } };
  try {
    event = JSON.parse(rawBody.toString('utf8'));
  } catch {
    res.status(400).json({ error: 'Invalid webhook payload.' });
    return;
  }

  if (!event.id || !event.type) {
    res.status(400).json({ error: 'Malformed webhook event.' });
    return;
  }

  // 3. Enforce idempotency BEFORE updating entitlements:
  //    Insert event.id into public.stripe_webhook_events (primary key).
  //    If PostgreSQL returns unique_violation (23505), immediately return 200 OK.
  //
  // 4. Process allowlisted event types only (using service_role Supabase client):
  //    - 'checkout.session.completed'
  //    - 'customer.subscription.updated'
  //    - 'customer.subscription.deleted'
  //    - 'invoice.payment_failed'
  //
  //    Never store card PAN, CVV, or expiry date. Only store:
  //    user_id, stripe_customer_id, plan_tier, subscription_status, current_period_end.

  res.status(200).json({ received: true, skeleton: true });
}
