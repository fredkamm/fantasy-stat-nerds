import { Badge } from "../../components/ui/Badge";
import { Breadcrumb } from "../../components/ui/Breadcrumb";
import { ResponsiveTable } from "../../components/ui/ResponsiveTable";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { mockLeague, mockPlayer } from "../../fixtures/mockData";

export function PlayerProfilePage() {
  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: mockLeague.name, to: `/leagues/${mockLeague.id}` },
          { label: mockPlayer.name },
        ]}
      />
      <SectionHeader
        title={mockPlayer.name}
        description="Ownership history inside this league series."
        action={
          <div className="flex gap-2">
            <Badge tone="accent">{mockPlayer.position}</Badge>
            <Badge>{mockPlayer.team}</Badge>
          </div>
        }
      />
      <ResponsiveTable caption="Player ownership history">
        <thead className="bg-(--surface-elevated) text-(--text-secondary)">
          <tr>
            <th className="px-4 py-3 font-medium">Season</th>
            <th className="px-4 py-3 font-medium">Manager</th>
            <th className="px-4 py-3 font-medium">Weeks</th>
          </tr>
        </thead>
        <tbody>
          {mockPlayer.ownership.map((row) => (
            <tr
              key={`${row.season}-${row.manager}`}
              className="border-t border-(--border)"
            >
              <td className="px-4 py-3">{row.season}</td>
              <td className="px-4 py-3">{row.manager}</td>
              <td className="px-4 py-3">{row.weeks}</td>
            </tr>
          ))}
        </tbody>
      </ResponsiveTable>
    </div>
  );
}
