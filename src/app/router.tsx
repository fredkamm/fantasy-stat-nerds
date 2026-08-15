import { BrowserRouter, Route, Routes } from "react-router";
import { AppShell } from "../components/layout/AppShell";
import { LeagueShell } from "../components/layout/LeagueShell";
import { HomePage } from "../pages/home/HomePage";
import { UserProfilePage } from "../pages/user/UserProfilePage";
import { LeagueOverviewPage } from "../pages/league/LeagueOverviewPage";
import { LeagueMembersPage } from "../pages/league/LeagueMembersPage";
import { ManagerProfilePage } from "../pages/league/ManagerProfilePage";
import { HeadToHeadPage } from "../pages/league/HeadToHeadPage";
import { LeagueSeasonsPage } from "../pages/league/LeagueSeasonsPage";
import { PlayoffsPage } from "../pages/league/PlayoffsPage";
import { SeasonPage } from "../pages/league/SeasonPage";
import { MatchupDetailPage } from "../pages/league/MatchupDetailPage";
import { PlayerProfilePage } from "../pages/league/PlayerProfilePage";
import { PlayersIndexPage } from "../pages/league/PlayersIndexPage";
import { DraftPage } from "../pages/league/DraftPage";
import { TechnicalStatusPage } from "../pages/technical/TechnicalStatusPage";

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<HomePage />} />
          <Route path="users/:userId" element={<UserProfilePage />} />
          <Route path="leagues/:leagueId" element={<LeagueShell />}>
            <Route index element={<LeagueOverviewPage />} />
            <Route path="members" element={<LeagueMembersPage />} />
            <Route path="managers/:managerId" element={<ManagerProfilePage />} />
            <Route path="h2h" element={<HeadToHeadPage />} />
            <Route path="playoffs" element={<PlayoffsPage />} />
            <Route path="seasons" element={<LeagueSeasonsPage />} />
            <Route path="seasons/:season" element={<SeasonPage />} />
            <Route
              path="seasons/:season/matchups/:week/:matchupPairId"
              element={<MatchupDetailPage />}
            />
            <Route path="players" element={<PlayersIndexPage />} />
            <Route path="players/:playerId" element={<PlayerProfilePage />} />
            <Route path="draft" element={<DraftPage />} />
          </Route>
          <Route path="technical-status" element={<TechnicalStatusPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
