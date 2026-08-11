import { useMemo, useState } from "react";
import { useParams } from "react-router";
import { AvatarCard } from "../../components/ui/AvatarCard";
import { SearchInput } from "../../components/ui/SearchInput";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { Select } from "../../components/ui/Select";
import { EmptyState } from "../../components/ui/EmptyState";
import { mockLeague } from "../../fixtures/mockData";

export function LeagueMembersPage() {
  const { leagueId = mockLeague.id } = useParams();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");

  const members = useMemo(() => {
    return mockLeague.members.filter((member) => {
      const matchesQuery = member.name.toLowerCase().includes(query.trim().toLowerCase());
      const matchesStatus = status === "all" || member.status === status;
      return matchesQuery && matchesStatus;
    });
  }, [query, status]);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="League members"
        description="Current and former managers in this continuing league series."
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <SearchInput
          label="Search members"
          placeholder="Search by name"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <Select
          label="Membership"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          options={[
            { value: "all", label: "All members" },
            { value: "current", label: "Current only" },
            { value: "former", label: "Former only" },
          ]}
        />
      </div>
      {members.length === 0 ? (
        <EmptyState
          title="No members match"
          description="Try clearing the search or switching membership filter."
          actionLabel="Clear filters"
          onAction={() => {
            setQuery("");
            setStatus("all");
          }}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {members.map((member) => (
            <AvatarCard
              key={member.id}
              name={member.name}
              subtitle={`${member.status} · ${member.record}`}
              initials={member.initials}
              to={`/leagues/${leagueId}/managers/${member.id}`}
              meta="Open manager profile"
            />
          ))}
        </div>
      )}
    </div>
  );
}
