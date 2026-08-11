import { useState } from "react";
import { Combobox } from "../../components/ui/Combobox";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { StatCard } from "../../components/ui/StatCard";
import { Tooltip } from "../../components/ui/Tooltip";
import { Badge } from "../../components/ui/Badge";
import { mockH2H, mockLeague } from "../../fixtures/mockData";
import { Info } from "lucide-react";

const managerOptions = mockLeague.members.map((member) => ({
  value: member.id,
  label: member.name,
}));

export function HeadToHeadPage() {
  const [managerA, setManagerA] = useState(managerOptions[0]?.value ?? "");
  const [managerB, setManagerB] = useState(managerOptions[1]?.value ?? "");

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Head-to-head & rivalry"
        description="Compare career and playoff series between two managers."
        action={
          <Tooltip content="Rivalry scoring will be formula-driven in a later phase.">
            <span className="inline-flex items-center gap-1 text-sm text-(--text-secondary)">
              <Info className="size-4" aria-hidden />
              About rivalry
            </span>
          </Tooltip>
        }
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Combobox
          label="Manager A"
          options={managerOptions}
          value={managerA}
          onChange={setManagerA}
        />
        <Combobox
          label="Manager B"
          options={managerOptions}
          value={managerB}
          onChange={setManagerB}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Badge tone="accent">
          {mockH2H.a} vs {mockH2H.b}
        </Badge>
        <Badge tone="warning">Mock series</Badge>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Career H2H" value={mockH2H.career} />
        <StatCard label="Playoff H2H" value={mockH2H.playoff} />
        <StatCard
          label="Avg margin"
          value={mockH2H.avgMargin}
          detail={mockH2H.rivalryNote}
        />
      </div>
    </div>
  );
}
