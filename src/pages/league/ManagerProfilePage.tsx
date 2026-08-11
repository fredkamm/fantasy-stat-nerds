import { Breadcrumb } from "../../components/ui/Breadcrumb";
import { MobileStatList } from "../../components/ui/MobileStatList";
import { ResponsiveTable } from "../../components/ui/ResponsiveTable";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { StatCard } from "../../components/ui/StatCard";
import { mockLeague, mockManager } from "../../fixtures/mockData";

export function ManagerProfilePage() {
  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: mockLeague.name, to: `/leagues/${mockLeague.id}` },
          { label: "Members", to: `/leagues/${mockLeague.id}/members` },
          { label: mockManager.name },
        ]}
      />
      <SectionHeader
        title={mockManager.name}
        description={`${mockManager.teamName} · career view stays with the person, not the franchise slot.`}
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Career record" value={mockManager.careerRecord} />
        <StatCard label="Playoff record" value={mockManager.playoffRecord} />
        <StatCard label="Championships" value={String(mockManager.championships)} />
      </div>

      <MobileStatList
        items={[
          { id: "career", label: "Career", value: mockManager.careerRecord },
          { id: "playoff", label: "Playoffs", value: mockManager.playoffRecord },
          {
            id: "titles",
            label: "Titles",
            value: String(mockManager.championships),
          },
        ]}
      />

      <SectionHeader title="Season finishes" />
      <ResponsiveTable caption="Season finishes">
        <thead className="bg-(--surface-elevated) text-(--text-secondary)">
          <tr>
            <th className="px-4 py-3 font-medium">Season</th>
            <th className="px-4 py-3 font-medium">Finish</th>
          </tr>
        </thead>
        <tbody>
          {mockManager.finishes.map((finish) => (
            <tr key={finish.season} className="border-t border-(--border)">
              <td className="px-4 py-3">{finish.season}</td>
              <td className="px-4 py-3">{finish.place}</td>
            </tr>
          ))}
        </tbody>
      </ResponsiveTable>
    </div>
  );
}
