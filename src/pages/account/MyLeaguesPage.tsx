import { Link2 } from "lucide-react";
import { LeaguesPanel } from "../../components/discovery/LeaguesPanel";
import { SleeperUsernameForm } from "../../components/account/SleeperUsernameForm";
import { IconWell } from "../../components/ui/IconWell";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { MainContainer } from "../../components/layout/MainContainer";
import { useAuth } from "../../lib/auth/useAuth";
import { useMyLeagues } from "../../lib/auth/useMyLeagues";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { formatPageTitle } from "../../lib/seo/site";

export function MyLeaguesPage() {
  useDocumentTitle(formatPageTitle("My leagues"));
  const { me } = useAuth();
  const leagues = useMyLeagues();

  if (!me?.sleeper) {
    return (
      <MainContainer className="max-w-md px-5 py-7">
        <div className="mx-auto flex w-full max-w-md flex-col items-center text-center">
          <IconWell icon={Link2} tone="accent" size="lg" />
          <h2 className="font-display mt-4 text-[19px] font-extrabold text-(--text-primary)">
            Link Sleeper to see your leagues
          </h2>
          <p className="mt-2 text-sm leading-[1.45] text-(--text-secondary)">
            Add your Sleeper username once and your leagues show up here and in the menu.
          </p>
          <div className="mt-6 w-full text-left">
            <SleeperUsernameForm afterSave="stay" />
          </div>
        </div>
      </MainContainer>
    );
  }

  return (
    <MainContainer className="max-w-3xl space-y-4">
      <h1 className="font-display text-[22px] font-extrabold tracking-tight">
        My leagues
      </h1>
      {leagues.status === "loading" || leagues.status === "idle" ? (
        <LoadingState label="Loading your leagues" />
      ) : null}
      {leagues.status === "error" ? (
        <ErrorState
          message={leagues.error ?? "Couldn't load your leagues."}
          onRetry={() => void leagues.refresh()}
        />
      ) : null}
      {leagues.status === "ready" ? (
        <LeaguesPanel leagues={leagues.leagues} notes={leagues.notes} />
      ) : null}
    </MainContainer>
  );
}
