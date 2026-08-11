import { Link, useParams } from "react-router";
import { MainContainer } from "../../components/layout/MainContainer";
import { AvatarCard } from "../../components/ui/AvatarCard";
import { Badge } from "../../components/ui/Badge";
import { Card } from "../../components/ui/Card";
import { PageHeader } from "../../components/ui/PageHeader";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { StatCard } from "../../components/ui/StatCard";
import { mockUser } from "../../fixtures/mockData";

export function UserProfilePage() {
  const { username = mockUser.username } = useParams();

  return (
    <MainContainer>
      <PageHeader
        eyebrow="Sleeper user"
        title={username}
        description={`${mockUser.displayName} · mock profile for layout review`}
        actions={<Badge tone="accent">Fixture data</Badge>}
      />

      <div className="mb-8 grid gap-4 sm:grid-cols-[auto_1fr] sm:items-center">
        <div
          className="font-display flex size-20 items-center justify-center rounded-full bg-(--accent-soft) text-2xl font-semibold text-(--accent)"
          aria-hidden
        >
          {mockUser.initials}
        </div>
        <p className="text-(--text-secondary)">
          Choose a league to explore historical analytics. Portfolio preview shows player
          shares across current leagues.
        </p>
      </div>

      <SectionHeader title="Leagues" description="Current leagues for this username." />
      <div className="mb-10 grid gap-4 sm:grid-cols-2">
        {mockUser.leagues.map((league) => (
          <Card key={league.id} as="article" className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-(--text-primary)">{league.name}</h3>
                <p className="text-sm text-(--text-secondary)">
                  {league.type} · {league.teams} teams · {league.season}
                </p>
              </div>
              <Badge>{league.type}</Badge>
            </div>
            <Link
              to={`/leagues/${league.id}`}
              className="min-h-touch inline-flex items-center font-medium"
            >
              Open league overview
            </Link>
          </Card>
        ))}
      </div>

      <SectionHeader
        title="Player portfolio preview"
        description="Shares owned across current leagues."
      />
      <div className="grid gap-3 sm:grid-cols-3">
        {mockUser.portfolioPreview.map((entry) => (
          <StatCard
            key={entry.player}
            label={entry.positions}
            value={String(entry.shares)}
            detail={entry.player}
          />
        ))}
      </div>

      <div className="mt-8">
        <AvatarCard
          name={mockUser.displayName}
          subtitle={`@${username}`}
          initials={mockUser.initials}
          meta="Mock avatar card"
        />
      </div>
    </MainContainer>
  );
}
