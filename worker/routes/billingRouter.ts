import { isProBillingEnabled } from "../env";
import { methodNotAllowed } from "./jsonResponse";
import { handleCheckout, handlePortal, handleStripeWebhook } from "./billing";

export async function routeBillingApi(
  request: Request,
  env: Env,
  url: URL,
): Promise<Response | null> {
  if (!isProBillingEnabled(env)) return null;
  if (url.pathname === "/api/billing/checkout") {
    return methodNotAllowed(request, "POST") ?? handleCheckout(request, env);
  }
  if (url.pathname === "/api/billing/portal") {
    return methodNotAllowed(request, "POST") ?? handlePortal(request, env);
  }
  if (url.pathname === "/api/stripe/webhook") {
    return methodNotAllowed(request, "POST") ?? handleStripeWebhook(request, env);
  }
  return null;
}
