import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import type { DiscoveryResponse } from "../../../shared/api/discovery";
import { LeagueDiscoveryCard } from "../../components/discovery/LeagueDiscoveryCard";
import { MainContainer } from "../../components/layout/MainContainer";
import { Badge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { PageHeader } from "../../components/ui/PageHeader";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { DiscoveryApiError, fetchDiscoveryByUserId } from "../../lib/api/discovery";

function initialsFor(displayName: string | null, username: string | null): string {
  const source = displayName || username || "?";
  const parts = source.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function UserProfilePage() {
  const { userId = "" } = useParams();

  if (!userId) {
    return (
      <MainContainer className="space-y-4">
        <ErrorState title="Missing user" message="No Sleeper user id was provided." />
        <Link to="/" className="min-h-touch inline-flex items-center font-medium">
          Back to username search
        </Link>
      </MainContainer>
    );
  }

  return <UserProfileLoaded userId={userId} />;
}

function UserProfileLoaded({ userId }: { userId: string }) {
  const [data, setData] = useState<DiscoveryResponse | null>(null);
  const [error, setError] = useState<{ title: string; message: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const discovery = await fetchDiscoveryByUserId(userId);
        if (!cancelled) setData(discovery);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof DiscoveryApiError) {
          if (err.code === "not_found") {
            setError({
              title: "User not found",
              message: "That Sleeper user id did not resolve.",
            });
          } else if (err.code === "unavailable") {
            setError({
              title: "Sleeper unavailable",
              message: "Sleeper is temporarily unavailable. Try again shortly.",
            });
          } else {
            setError({ title: "Lookup failed", message: err.message });
          }
        } else {
          setError({
            title: "Lookup failed",
            message: "Could not load this Sleeper profile.",
          });
        }
        setData(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [userId, reloadKey]);

  if (loading) {
    return (
      <MainContainer>
        <LoadingState label="Loading Sleeper profile" />
      </MainContainer>
    );
  }

  if (error) {
    return (
      <MainContainer className="space-y-4">
        <ErrorState
          title={error.title}
          message={error.message}
          onRetry={() => setReloadKey((value) => value + 1)}
        />
        <Link to="/" className="min-h-touch inline-flex items-center font-medium">
          Back to username search
        </Link>
      </MainContainer>
    );
  }

  if (!data) {
    return null;
  }

  const title = data.user.displayName || data.user.username || data.user.managerId;
  const handle = data.user.username ? `@${data.user.username}` : data.user.managerId;

  return (
    <MainContainer>
      <PageHeader
        eyebrow="Sleeper user"
        title={title}
        description={`${handle} · NFL season ${data.nflSeason ?? "unknown"}`}
        actions={<Badge tone="accent">Live Sleeper</Badge>}
      />

      <div className="mb-8 grid gap-4 sm:grid-cols-[auto_1fr] sm:items-center">
        {data.user.avatarUrl ? (
          <img
            src={data.user.avatarUrl}
            alt=""
            className="size-20 rounded-full object-cover"
            width={80}
            height={80}
          />
        ) : (
          <div
            className="font-display flex size-20 items-center justify-center rounded-full bg-(--accent-soft) text-2xl font-semibold text-(--accent)"
            aria-hidden
          >
            {initialsFor(data.user.displayName, data.user.username)}
          </div>
        )}
        <p className="text-(--text-secondary)">
          Choose a league to continue. Historical analytics appear after season import in a
          later phase — nothing here invents stats.
        </p>
      </div>

      <SectionHeader
        title="Leagues"
        description={
          data.nflSeason
            ? `NFL leagues for season ${data.nflSeason}.`
            : "League season could not be determined from Sleeper."
        }
      />

      {data.notes.length > 0 ? (
        <ul className="mb-4 list-disc space-y-1 pl-5 text-sm text-(--text-secondary)">
          {data.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      ) : null}

      {data.leagues.length === 0 ? (
        <EmptyState
          title="No NFL leagues found"
          description="This user has no leagues for the current Sleeper NFL season (and no prior-season fallback)."
        />
      ) : (
        <div className="mb-10 grid gap-4 sm:grid-cols-2">
          {data.leagues.map((league) => (
            <LeagueDiscoveryCard key={league.leagueSeasonId} league={league} />
          ))}
        </div>
      )}
    </MainContainer>
  );
}
