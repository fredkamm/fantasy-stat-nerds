import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { SESSION_TTL_DAYS } from "../../../shared/api/account";
import { PlanBadge } from "../../components/account/PlanBadge";
import { ManagerAvatar } from "../../components/league/ManagerAvatar";
import { MainContainer } from "../../components/layout/MainContainer";
import { Button } from "../../components/ui/Button";
import { openBillingPortal, startCheckout } from "../../lib/api/billing";
import { ApiError } from "../../lib/api/parseApiJson";
import { accountDisplayName } from "../../lib/auth/accountLabel";
import { rememberReturnTo } from "../../lib/auth/returnTo";
import { useAuth } from "../../lib/auth/useAuth";
import { useMyLeagues } from "../../lib/auth/useMyLeagues";
import { countLabel } from "../../lib/format/count";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { formatPageTitle } from "../../lib/seo/site";

export function AccountPage() {
  useDocumentTitle(formatPageTitle("Account"));
  const navigate = useNavigate();
  const { me, signOut, clearLocal, refresh } = useAuth();
  const { leagues, clear: clearLeagues } = useMyLeagues();
  const [billingError, setBillingError] = useState<string | null>(null);
  const [billingPending, setBillingPending] = useState(false);
  if (!me) return null;

  const name = accountDisplayName(me);
  const billing = me.billing;

  async function onUpgrade() {
    setBillingPending(true);
    setBillingError(null);
    try {
      const result = await startCheckout();
      if (result === "already_pro") {
        await refresh();
        setBillingPending(false);
      }
    } catch (caught) {
      setBillingError(
        caught instanceof ApiError
          ? caught.message
          : "Billing couldn't be started. Try again.",
      );
      setBillingPending(false);
    }
  }

  async function onManage() {
    setBillingPending(true);
    setBillingError(null);
    try {
      await openBillingPortal();
    } catch (caught) {
      setBillingError(
        caught instanceof ApiError
          ? caught.message
          : "Billing couldn't be opened. Try again.",
      );
      setBillingPending(false);
    }
  }

  const planLine =
    billing?.status === "past_due"
      ? "Payment failed. Update your card to keep Pro."
      : billing?.status === "active" && billing.cancelAtPeriodEnd
        ? `Pro · Ends ${formatPlanDate(billing.periodEnd)}`
        : billing?.status === "active"
          ? `Pro · Renews ${formatPlanDate(billing.periodEnd)}`
          : "Free";

  async function onSignOut() {
    // Move off the signed-in route before the session clears so home stays put.
    navigate("/", { replace: true });
    try {
      await signOut();
    } finally {
      clearLocal();
      clearLeagues();
    }
  }

  return (
    <MainContainer className="max-w-md px-4 py-5">
      <div className="flex items-center gap-3">
        <ManagerAvatar
          size="identity"
          url={me.sleeper?.avatarUrl}
          displayName={name}
          username={me.sleeper?.username ?? name}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-lg font-extrabold text-(--text-primary)">
              {name}
            </h1>
            <PlanBadge plan={me.user.plan} />
          </div>
          <p className="truncate text-[13px] text-(--text-secondary)">{me.user.email}</p>
        </div>
      </div>

      <section className="mt-6">
        <h2 className="text-[11px] font-extrabold tracking-[0.08em] text-(--text-secondary) uppercase">
          Sleeper
        </h2>
        <div className="mt-2 overflow-hidden rounded-xl border border-(--border) bg-(--surface)">
          {me.sleeper ? (
            <div className="flex items-center gap-3 p-3.5">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-(--text-primary)">
                  {me.sleeper.username}
                </p>
                <p className="text-[13px] text-(--text-secondary)">
                  {countLabel(leagues.length, "league")} linked
                </p>
              </div>
              <Link to="/link-sleeper" className="text-sm font-bold text-(--accent)">
                Change
              </Link>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3 p-3.5">
              <p className="text-(--text-primary)">Not linked</p>
              <Link to="/link-sleeper" className="text-sm font-bold text-(--accent)">
                Link
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="mt-5">
        <h2 className="text-[11px] font-extrabold tracking-[0.08em] text-(--text-secondary) uppercase">
          Plan
        </h2>
        <div className="mt-2 overflow-hidden rounded-xl border border-(--border) bg-(--surface)">
          <div className="flex items-center justify-between gap-3 p-3.5">
            <p className="font-semibold text-(--text-primary)">{planLine}</p>
            {billing?.status === "active" || billing?.status === "past_due" ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={billingPending}
                onClick={() => void onManage()}
              >
                Manage billing
              </Button>
            ) : me.sleeper ? (
              <Button
                type="button"
                size="sm"
                disabled={billingPending}
                onClick={() => void onUpgrade()}
              >
                Upgrade to Pro
              </Button>
            ) : (
              <Link
                to="/link-sleeper"
                className="text-sm font-bold text-(--accent)"
                onClick={() => rememberReturnTo("/account")}
              >
                Upgrade to Pro
              </Link>
            )}
          </div>
          {billingError ? (
            <p className="px-3.5 pb-3.5 text-sm text-(--danger)">{billingError}</p>
          ) : null}
        </div>
      </section>

      <section className="mt-5">
        <h2 className="text-[11px] font-extrabold tracking-[0.08em] text-(--text-secondary) uppercase">
          Session
        </h2>
        <div className="mt-2 overflow-hidden rounded-xl border border-(--border) bg-(--surface)">
          <div className="p-3.5">
            <p className="font-semibold text-(--text-primary)">This device</p>
            <p className="text-[13px] text-(--text-secondary)">
              Stays signed in for {SESSION_TTL_DAYS} days
            </p>
          </div>
        </div>
      </section>

      <Button
        type="button"
        variant="secondary"
        className="mt-6 w-full font-bold text-(--danger)!"
        onClick={() => void onSignOut()}
      >
        Sign out
      </Button>
    </MainContainer>
  );
}

function formatPlanDate(epochMs: number | null): string {
  if (epochMs == null) return "soon";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(epochMs));
}
