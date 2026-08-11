import { Link } from "react-router";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { StatCard } from "../../components/ui/StatCard";
import { StaleDataState } from "../../components/ui/StaleDataState";
import { mockLeague, mockPlayer } from "../../fixtures/mockData";

export function LeagueOverviewPage() {
  return (
    <div className="space-y-6">
      <StaleDataState message="Mock league overview — later phases replace this with live Sleeper calculations." />
      <SectionHeader
        title="League snapshot"
        description="High-level history cues managers care about first."
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {mockLeague.overviewStats.map((stat) => (
          <StatCard
            key={stat.label}
            label={stat.label}
            value={stat.value}
            detail={stat.detail}
          />
        ))}
      </div>
      <p className="text-sm text-(--text-secondary)">
        Jump to <Link to="members">members</Link>, <Link to="h2h">head-to-head</Link>,{" "}
        <Link to={`managers/${mockLeague.members[0]?.id}`}>a manager profile</Link>, or{" "}
        <Link to={`players/${mockPlayer.id}`}>sample player profile</Link>.
      </p>
    </div>
  );
}
