import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { Dialog } from "../../components/ui/Dialog";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { ResponsiveTable } from "../../components/ui/ResponsiveTable";
import { mockSettingsHistory } from "../../fixtures/mockData";

export function SettingsHistoryPage() {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="League settings history"
        description="How the league rules changed over time."
        action={
          <Button variant="secondary" onClick={() => setOpen(true)}>
            About this view
          </Button>
        }
      />
      <ResponsiveTable caption="Settings history">
        <thead className="bg-(--surface-elevated) text-(--text-secondary)">
          <tr>
            <th className="px-4 py-3 font-medium">Season</th>
            <th className="px-4 py-3 font-medium">Change</th>
          </tr>
        </thead>
        <tbody>
          {mockSettingsHistory.map((row) => (
            <tr
              key={`${row.season}-${row.change}`}
              className="border-t border-(--border)"
            >
              <td className="px-4 py-3">{row.season}</td>
              <td className="px-4 py-3">{row.change}</td>
            </tr>
          ))}
        </tbody>
      </ResponsiveTable>
      <Dialog open={open} title="Settings history" onClose={() => setOpen(false)}>
        <p className="text-sm text-(--text-secondary)">
          This mock page establishes hierarchy for later seasons-backed settings diffs.
          Missing source data should surface as unavailable—not invented defaults.
        </p>
      </Dialog>
    </div>
  );
}
