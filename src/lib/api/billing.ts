import { ApiError, parseApiJson } from "./parseApiJson";

type CheckoutUrl = { url: string };

function isUrl(value: unknown): value is CheckoutUrl {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { url?: unknown }).url === "string"
  );
}

async function postBilling(path: string): Promise<CheckoutUrl> {
  const response = await fetch(path, { method: "POST" });
  return parseApiJson(response, isUrl);
}

/** Sends the browser to Stripe Checkout. `already_pro` means refresh `/api/me`. */
export async function startCheckout(): Promise<"redirect" | "already_pro"> {
  try {
    const { url } = await postBilling("/api/billing/checkout");
    window.location.assign(url);
    return "redirect";
  } catch (error) {
    if (error instanceof ApiError && error.code === "already_pro") {
      return "already_pro";
    }
    throw error;
  }
}

/** Sends the browser to the Stripe Customer Portal. */
export async function openBillingPortal(): Promise<void> {
  const { url } = await postBilling("/api/billing/portal");
  window.location.assign(url);
}
