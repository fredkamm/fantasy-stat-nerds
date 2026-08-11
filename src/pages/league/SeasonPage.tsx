import { SectionHeader } from "../../components/ui/SectionHeader";
import { StatCard } from "../../components/ui/StatCard";
import { ResponsiveTable } from "../../components/ui/ResponsiveTable";
import { mockSeason } from "../../fixtures/mockData";

export function SeasonPage() {
  return (
    <div className="space-y-6">
      <SectionHeader
        title={`${mockSeason.year} season`}
        description="Season explorer shell for finishes, highlights, and weekly results."
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Champion" value={mockSeason.champion} />
        <StatCard label="Runner-up" value={mockSeason.runnerUp} />
        <StatCard label="Regular season #1" value={mockSeason.regularSeasonLeader} />
      </div>
      <ResponsiveTable caption={`${mockSeason.year} sample weeks`}>
        <thead className="bg-(--surface-elevated) text-(--text-secondary)">
          <tr>
            <th className="px-4 py-3 font-medium">Week</th>
            <th className="px-4 py-3 font-medium">Result</th>
            <th className="px-4 py-3 font-medium">Score</th>
          </tr>
        </thead>
        <tbody>
          {mockSeason.weeks.map((week) => (
            <tr key={week.week} className="border-t border-(--border)">
              <td className="px-4 py-3">{week.week}</td>
              <td className="px-4 py-3">{week.matchup}</td>
              <td className="px-4 py-3 font-mono text-xs sm:text-sm">{week.score}</td>
            </tr>
          ))}
        </tbody>
      </ResponsiveTable>
    </div>
  );
}
