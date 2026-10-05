import { CircleAlert } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { SESSION_TTL_DAYS } from "../../../shared/api/account";
import { PRO_PLANS } from "../../../shared/api/billing";
import { PlanBadge } from "../../components/account/PlanBadge";
import { ManagerAvatar } from "../../components/league/ManagerAvatar";
import { MainContainer } from "../../components/layout/MainContainer";
import { Button } from "../../components/ui/Button";
import { openBillingPortal } from "../../lib/api/billing";
import { ApiError } from "../../lib/api/parseApiJson";
import { accountDisplayName } from "../../lib/auth/accountLabel";
import { useAuth } from "../../lib/auth/useAuth";
import { useMyLeagues } from "../../lib/auth/useMyLeagues";
import { countLabel } from "../../lib/format/count";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { formatPageTitle } from "../../lib/seo/site";

export function AccountPage() {
  useDocumentTitle(formatPageTitle("Account"));
  const navigate = useNavigate();
  const { me, signOut, clearLocal } = useAuth();
  const { leagues, clear: clearLeagues } = useMyLeagues();
  const [billingError, setBillingError] = useState<string | null>(null);
  const [billingPending, setBillingPending] = useState(false);
  if (!me) return null;

  const name = accountDisplayName(me);
  const billing = me.billing;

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

  const isPastDue = billing?.status === "past_due";
  const isPro = billing?.status === "active";
  const planName = billing?.interval ? PRO_PLANS[billing.interval].name : null;
  const planWhen =
    billing?.status === "active"
      ? `${billing.cancelAtPeriodEnd ? "Ends" : "Renews"} ${formatPlanDate(billing.periodEnd)}`
      : null;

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
            {me.proBillingEnabled ? <PlanBadge plan={me.user.plan} /> : null}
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
            <Link
              to="/link-sleeper"
              className="flex items-center gap-3 p-3.5 hover:bg-(--surface-elevated)"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-(--text-primary)">
                  {me.sleeper.username}
                </p>
                <p className="text-[13px] text-(--text-secondary)">
                  {countLabel(leagues.length, "league")} linked
                </p>
              </div>
              <span className="text-sm font-bold text-(--accent)">Change</span>
            </Link>
          ) : (
            <Link
              to="/link-sleeper"
              className="flex items-center justify-between gap-3 p-3.5 hover:bg-(--surface-elevated)"
            >
              <p className="text-(--text-primary)">Not linked</p>
              <span className="text-sm font-bold text-(--accent)">Link</span>
            </Link>
          )}
        </div>
      </section>

      {me.proBillingEnabled ? (
        <section className="mt-5">
          <h2 className="text-[11px] font-extrabold tracking-[0.08em] text-(--text-secondary) uppercase">
            Plan
          </h2>
          {isPro || isPastDue ? (
            <button
              type="button"
              disabled={billingPending}
              onClick={() => void onManage()}
              className={
                isPastDue
                  ? "mt-2 flex w-full items-center gap-3 rounded-xl border border-(--warning)/35 bg-[rgb(224_177_85/0.10)] p-3.5 text-left hover:brightness-110 disabled:opacity-45"
                  : "mt-2 flex w-full items-center gap-3 rounded-xl border border-(--border) bg-(--surface) p-3.5 text-left hover:bg-(--surface-elevated) disabled:opacity-45"
              }
            >
              {isPastDue ? (
                <span className="flex min-w-0 flex-1 items-start gap-2 text-[13px] text-[#f5c26b]">
                  <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
                  <span>Payment failed. Update your card to keep Pro.</span>
                </span>
              ) : (
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-(--text-primary)">
                    <span className="text-(--pro)">Pro</span>
                    {planName ? ` · ${planName}` : null}
                  </span>
                  <span className="block text-[13px] text-(--text-secondary)">
                    {planWhen}
                  </span>
                </span>
              )}
              <span className="shrink-0 text-sm font-bold text-(--accent)">
                Manage billing
              </span>
            </button>
          ) : (
            <div className="mt-2 flex items-center gap-3 rounded-xl border border-(--border) bg-(--surface) p-3.5">
              <p className="min-w-0 flex-1 font-semibold text-(--text-primary)">Free</p>
              <Link
                to={me.sleeper ? "/tools/lineup" : "/link-sleeper"}
                className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-md bg-(--accent) px-3 text-sm font-bold text-(--accent-contrast)"
              >
                Upgrade to Pro
              </Link>
            </div>
          )}
          {billingError ? (
            <p className="mt-2 text-sm text-(--danger)">{billingError}</p>
          ) : null}
        </section>
      ) : null}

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
