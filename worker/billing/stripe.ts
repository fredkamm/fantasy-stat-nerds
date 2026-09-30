import Stripe from "stripe";
import type { ProPlanKey } from "../../shared/api/billing";

/** Version shipped with the installed `stripe` package. */
const STRIPE_API_VERSION = "2026-08-26.dahlia";

export function createStripe(secretKey: string): Stripe {
  return new Stripe(secretKey, {
    apiVersion: STRIPE_API_VERSION,
    httpClient: Stripe.createFetchHttpClient(),
  });
}

export function stripeCryptoProvider(): Stripe.CryptoProvider {
  return Stripe.createSubtleCryptoProvider();
}

function customerId(customer: Stripe.Subscription["customer"]): string {
  return typeof customer === "string" ? customer : customer.id;
}

function planForStatus(status: Stripe.Subscription.Status): "free" | "pro" {
  return status === "active" || status === "trialing" || status === "past_due"
    ? "pro"
    : "free";
}

function planInterval(subscription: Stripe.Subscription): ProPlanKey | null {
  const price = subscription.items.data[0]?.price;
  if (!price || typeof price === "string") return null;
  const recurring = price.recurring;
  if (!recurring) return null;
  if (recurring.interval === "month" && recurring.interval_count === 1) return "monthly";
  if (recurring.interval === "month" && recurring.interval_count === 6)
    return "six_month";
  if (recurring.interval === "year" && recurring.interval_count === 1) return "yearly";
  return null;
}

/**
 * Writes the latest subscription onto the billing row and `users.plan` together.
 * No billing row means the customer was not created by this app.
 */
export async function syncSubscription(
  db: D1Database,
  stripe: Stripe,
  subscriptionId: string,
  now: number,
): Promise<void> {
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  const stripeCustomerId = customerId(subscription.customer);
  const row = await db
    .prepare(`SELECT user_id FROM billing WHERE stripe_customer_id = ?1`)
    .bind(stripeCustomerId)
    .first<{ user_id: string }>();
  if (!row) {
    console.info("stripe sync skipped: no billing row");
    return;
  }

  const periodEndSeconds = subscription.items.data[0]?.current_period_end ?? null;
  // Newer Stripe cancels set `cancel_at` and leave `cancel_at_period_end` false.
  const scheduledCancel =
    subscription.cancel_at_period_end ||
    (subscription.cancel_at != null && subscription.cancel_at > 0);
  const endSeconds = scheduledCancel
    ? (subscription.cancel_at ?? periodEndSeconds)
    : periodEndSeconds;
  const periodEndMs = endSeconds == null ? null : endSeconds * 1000;
  await db.batch([
    db
      .prepare(
        `UPDATE billing
         SET stripe_subscription_id = ?1,
             status = ?2,
             current_period_end = ?3,
             cancel_at_period_end = ?4,
             plan_interval = ?5,
             updated_at = ?6
         WHERE user_id = ?7`,
      )
      .bind(
        subscription.id,
        subscription.status,
        periodEndMs,
        scheduledCancel ? 1 : 0,
        planInterval(subscription),
        now,
        row.user_id,
      ),
    db
      .prepare(`UPDATE users SET plan = ?1, updated_at = ?2 WHERE id = ?3`)
      .bind(planForStatus(subscription.status), now, row.user_id),
  ]);
}
