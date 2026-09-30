import { z } from "zod";
import type Stripe from "stripe";
import type { ProPlanKey } from "../../shared/api/billing";
import { requireSession } from "../auth/access";
import { createStripe, stripeCryptoProvider, syncSubscription } from "../billing/stripe";
import { readBillingEnv } from "../env";
import { readJsonBody } from "../http/readLimitedJson";
import { rejectCrossOrigin } from "../http/sameOrigin";
import { json, withSetCookie } from "./jsonResponse";

const checkoutRequestSchema = z.object({
  plan: z.enum(["monthly", "six_month", "yearly"]),
});

const WEBHOOK_MAX_BYTES = 64 * 1024;

function billingUnavailable(): Response {
  return json(
    { error: "billing_unavailable", message: "Billing isn't available right now." },
    503,
  );
}

function billingFailed(): Response {
  return json(
    { error: "billing_failed", message: "Billing couldn't be started. Try again." },
    502,
  );
}

export async function handleCheckout(
  request: Request,
  env: Env,
  now = Date.now(),
): Promise<Response> {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;

  const billing = readBillingEnv(env);
  if (!billing) return billingUnavailable();

  const session = await requireSession(request, env, now);
  if (session instanceof Response) return session;

  const body = await readJsonBody(request, checkoutRequestSchema);
  if (!body.ok) {
    return withSetCookie(
      json({ error: "invalid_plan", message: "Choose a Pro plan." }, 400),
      session.setCookie,
      "private, no-store",
    );
  }
  const plan: ProPlanKey = body.value.plan;

  if (!session.sleeperLink) {
    return withSetCookie(
      json(
        {
          error: "sleeper_link_required",
          message: "Link a Sleeper account to see your leagues.",
        },
        403,
      ),
      session.setCookie,
      "private, no-store",
    );
  }
  if (session.user.plan === "pro") {
    return withSetCookie(
      json({ error: "already_pro", message: "This account is already Pro." }, 409),
      session.setCookie,
      "private, no-store",
    );
  }

  const stripe = createStripe(billing.secretKey);
  const origin = new URL(request.url).origin;
  try {
    const existing = await env.DB.prepare(
      `SELECT stripe_customer_id FROM billing WHERE user_id = ?1`,
    )
      .bind(session.user.id)
      .first<{ stripe_customer_id: string }>();

    let customerId = existing?.stripe_customer_id ?? null;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: session.user.email,
        metadata: { user_id: session.user.id },
      });
      customerId = customer.id;
      await env.DB.prepare(
        `INSERT INTO billing (
           user_id, stripe_customer_id, stripe_subscription_id, status,
           current_period_end, cancel_at_period_end, updated_at
         ) VALUES (?1, ?2, NULL, NULL, NULL, 0, ?3)`,
      )
        .bind(session.user.id, customerId, now)
        .run();
    }

    const checkout = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      client_reference_id: session.user.id,
      line_items: [{ price: billing.prices[plan], quantity: 1 }],
      subscription_data: { metadata: { user_id: session.user.id } },
      success_url: `${origin}/billing/success`,
      cancel_url: `${origin}/tools/lineup`,
    });
    if (!checkout.url) return billingFailed();
    return withSetCookie(
      json({ url: checkout.url }),
      session.setCookie,
      "private, no-store",
    );
  } catch (error) {
    console.error(
      "stripe checkout failed",
      error instanceof Error ? error.name : "error",
    );
    return withSetCookie(billingFailed(), session.setCookie, "private, no-store");
  }
}

export async function handlePortal(
  request: Request,
  env: Env,
  now = Date.now(),
): Promise<Response> {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;

  const billing = readBillingEnv(env);
  if (!billing) return billingUnavailable();

  const session = await requireSession(request, env, now);
  if (session instanceof Response) return session;

  const row = await env.DB.prepare(
    `SELECT stripe_customer_id FROM billing WHERE user_id = ?1`,
  )
    .bind(session.user.id)
    .first<{ stripe_customer_id: string }>();
  if (!row) {
    return withSetCookie(
      json({ error: "no_billing", message: "No billing account yet." }, 404),
      session.setCookie,
      "private, no-store",
    );
  }

  const stripe = createStripe(billing.secretKey);
  const origin = new URL(request.url).origin;
  try {
    const portal = await stripe.billingPortal.sessions.create({
      customer: row.stripe_customer_id,
      return_url: `${origin}/account`,
    });
    return withSetCookie(
      json({ url: portal.url }),
      session.setCookie,
      "private, no-store",
    );
  } catch (error) {
    console.error("stripe portal failed", error instanceof Error ? error.name : "error");
    return withSetCookie(billingFailed(), session.setCookie, "private, no-store");
  }
}

function subscriptionIdFromCheckout(session: Stripe.Checkout.Session): string | null {
  const subscription = session.subscription;
  if (!subscription) return null;
  return typeof subscription === "string" ? subscription : subscription.id;
}

export async function handleStripeWebhook(request: Request, env: Env): Promise<Response> {
  const billing = readBillingEnv(env);
  if (!billing) return billingUnavailable();

  const signature = request.headers.get("Stripe-Signature");
  if (!signature) {
    return json(
      { error: "invalid_signature", message: "Webhook signature was rejected." },
      400,
    );
  }

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > WEBHOOK_MAX_BYTES) {
    return json(
      { error: "payload_too_large", message: "Webhook payload is too large." },
      413,
    );
  }
  const payload = await request.text();
  if (payload.length > WEBHOOK_MAX_BYTES) {
    return json(
      { error: "payload_too_large", message: "Webhook payload is too large." },
      413,
    );
  }

  const stripe = createStripe(billing.secretKey);
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      payload,
      signature,
      billing.webhookSecret,
      undefined,
      stripeCryptoProvider(),
    );
  } catch {
    return json(
      { error: "invalid_signature", message: "Webhook signature was rejected." },
      400,
    );
  }

  try {
    if (event.type === "checkout.session.completed") {
      const subscriptionId = subscriptionIdFromCheckout(event.data.object);
      if (subscriptionId) {
        await syncSubscription(env.DB, stripe, subscriptionId, Date.now());
      }
    } else if (
      event.type === "customer.subscription.created" ||
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted"
    ) {
      await syncSubscription(env.DB, stripe, event.data.object.id, Date.now());
    }
  } catch (error) {
    console.error(
      "stripe webhook sync failed",
      error instanceof Error ? error.name : "error",
    );
    return json({ error: "sync_failed", message: "Billing sync failed." }, 500);
  }

  return json({ received: true });
}
