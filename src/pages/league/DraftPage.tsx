import { SectionHeader } from "../../components/ui/SectionHeader";
import { Badge } from "../../components/ui/Badge";
import { ResponsiveTable } from "../../components/ui/ResponsiveTable";
import { mockDraft } from "../../fixtures/mockData";

export function DraftPage() {
  return (
    <div className="space-y-6">
      <SectionHeader
        title={`${mockDraft.year} draft`}
        description="Draft board shell for picks, repeat drafting, and later pick lineage."
        action={<Badge tone="accent">{mockDraft.type}</Badge>}
      />
      <ResponsiveTable caption={`${mockDraft.year} draft picks`}>
        <thead className="bg-(--surface-elevated) text-(--text-secondary)">
          <tr>
            <th className="px-4 py-3 font-medium">Rnd</th>
            <th className="px-4 py-3 font-medium">Pick</th>
            <th className="px-4 py-3 font-medium">Manager</th>
            <th className="px-4 py-3 font-medium">Player</th>
          </tr>
        </thead>
        <tbody>
          {mockDraft.picks.map((pick) => (
            <tr key={`${pick.round}-${pick.pick}`} className="border-t border-(--border)">
              <td className="px-4 py-3">{pick.round}</td>
              <td className="px-4 py-3">{pick.pick}</td>
              <td className="px-4 py-3">{pick.manager}</td>
              <td className="px-4 py-3">{pick.player}</td>
            </tr>
          ))}
        </tbody>
      </ResponsiveTable>
    </div>
  );
}
