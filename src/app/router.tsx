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
import { PlayerProfilePage } from "../pages/league/PlayerProfilePage";
import { PlayersIndexPage } from "../pages/league/PlayersIndexPage";
import { DraftPage } from "../pages/league/DraftPage";
import { TechnicalStatusPage } from "../pages/technical/TechnicalStatusPage";
import { ToolsPage } from "../pages/tools/ToolsPage";
import { LineupPlaceholderPage } from "../pages/tools/LineupPlaceholderPage";
import { SignInPage } from "../pages/account/SignInPage";
import { CheckEmailPage } from "../pages/account/CheckEmailPage";
import { VerifySignInPage } from "../pages/account/VerifySignInPage";
import { LinkExpiredPage } from "../pages/account/LinkExpiredPage";
import { LinkSleeperPage } from "../pages/account/LinkSleeperPage";
import { MyLeaguesPage } from "../pages/account/MyLeaguesPage";
import { AccountPage } from "../pages/account/AccountPage";
import { RequireSignedIn } from "../components/account/RequireSignedIn";
import { ProGate } from "../components/account/ProGate";
import { SubscribeSuccessPage } from "../pages/billing/SubscribeSuccessPage";
import { ManagerSignInGate } from "../components/account/ManagerSignInGate";
import { SignInGate } from "../components/account/SignInGate";

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<HomePage />} />
          <Route path="sign-in" element={<SignInPage />} />
          <Route path="sign-in/check-email" element={<CheckEmailPage />} />
          <Route path="sign-in/verify" element={<VerifySignInPage />} />
          <Route path="sign-in/expired" element={<LinkExpiredPage />} />
          <Route element={<RequireSignedIn />}>
            <Route path="link-sleeper" element={<LinkSleeperPage />} />
            <Route path="my-leagues" element={<MyLeaguesPage />} />
            <Route path="account" element={<AccountPage />} />
            <Route path="billing/success" element={<SubscribeSuccessPage />} />
          </Route>
          <Route path="tools" element={<ToolsPage />} />
          <Route element={<ProGate />}>
            <Route path="tools/lineup" element={<LineupPlaceholderPage />} />
          </Route>
          <Route path="users/:userId" element={<UserProfilePage />} />
          <Route path="leagues/:leagueId" element={<LeagueShell />}>
            <Route index element={<LeagueOverviewPage />} />
            <Route path="members" element={<LeagueMembersPage />} />
            <Route element={<ManagerSignInGate />}>
              <Route path="managers/:managerId" element={<ManagerProfilePage />} />
            </Route>
            <Route element={<SignInGate />}>
              <Route path="h2h" element={<HeadToHeadPage />} />
            </Route>
            <Route path="playoffs" element={<PlayoffsPage />} />
            <Route path="seasons" element={<LeagueSeasonsPage />} />
            <Route path="seasons/:season" element={<SeasonPage />} />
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
