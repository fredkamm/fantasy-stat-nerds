import { Outlet, useParams } from "react-router";
import { mockLeague } from "../../fixtures/mockData";
import { MainContainer } from "./MainContainer";
import { LeagueHeader } from "./LeagueHeader";
import { LeagueNav } from "./LeagueNav";
import { MobileLeagueNav } from "./MobileLeagueNav";

export function LeagueShell() {
  const { leagueId = mockLeague.id } = useParams();

  return (
    <MainContainer>
      <LeagueHeader
        name={mockLeague.name}
        season={mockLeague.season}
        scoring={mockLeague.scoring}
        founded={mockLeague.founded}
      />
      <MobileLeagueNav leagueId={leagueId} />
      <LeagueNav leagueId={leagueId} />
      <Outlet />
    </MainContainer>
  );
}
