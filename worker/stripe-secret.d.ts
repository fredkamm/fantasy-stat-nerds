export {};

declare global {
  interface Env {
    STRIPE_SECRET_KEY?: string;
    STRIPE_WEBHOOK_SECRET?: string;
    STRIPE_PRICE_MONTHLY?: string;
    STRIPE_PRICE_SIX_MONTH?: string;
    STRIPE_PRICE_YEARLY?: string;
  }
}
