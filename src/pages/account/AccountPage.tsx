import { Link, useNavigate } from "react-router";
import { SESSION_TTL_DAYS } from "../../../shared/api/account";
import { PlanBadge } from "../../components/account/PlanBadge";
import { ManagerAvatar } from "../../components/league/ManagerAvatar";
import { MainContainer } from "../../components/layout/MainContainer";
import { Button } from "../../components/ui/Button";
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
  if (!me) return null;

  const name = accountDisplayName(me);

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
