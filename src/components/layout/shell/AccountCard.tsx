import { NavLink } from "react-router";
import type { MeResponse } from "../../../../shared/api/account";
import { PlanBadge } from "../../account/PlanBadge";
import { ManagerAvatar } from "../../league/ManagerAvatar";
import { accountDisplayName } from "../../../lib/auth/accountLabel";

export function AccountCard({
  me,
  onNavigate,
}: {
  me: MeResponse;
  onNavigate?: () => void;
}) {
  const name = accountDisplayName(me);
  const showPlan = me.proBillingEnabled;
  const planLabel = me.user.plan === "pro" ? "Pro plan" : "Free plan";

  return (
    <NavLink
      to="/account"
      onClick={onNavigate}
      aria-label={showPlan ? `Account, ${name}, ${planLabel}` : `Account, ${name}`}
      className="flex items-center gap-2.5 rounded-md border border-(--border) bg-(--surface) p-3"
    >
      <ManagerAvatar
        size="nav"
        url={me.sleeper?.avatarUrl}
        displayName={name}
        username={me.sleeper?.username ?? name}
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12.5px] font-bold text-(--text-primary)">
          {name}
        </span>
        <span className="block text-[11px] text-(--text-secondary)">Account</span>
      </span>
      {showPlan ? <PlanBadge plan={me.user.plan} /> : null}
    </NavLink>
  );
}
