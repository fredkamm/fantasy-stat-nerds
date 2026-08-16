import { Link } from "react-router";
import { Sparkles } from "lucide-react";
import type { SeasonNotableDto } from "../../../../shared/api/seasons";
import { CollapsibleCard } from "../../ui/CollapsibleCard";

export function SeasonHighlightsCard({
  notables,
  open,
  onToggle,
}: {
  notables: SeasonNotableDto[];
  open: boolean;
  onToggle: () => void;
}) {
  const first = notables[0];
  const preview = first
    ? `${first.label} · ${first.managerLabel} · ${first.highlight.toFixed(1)}`
    : "No highlights yet.";

  return (
    <CollapsibleCard
      id="highlights"
      title="Season highlights"
      icon={Sparkles}
      iconTone="info"
      open={open}
      onToggle={onToggle}
      preview={preview}
    >
      <ul className="divide-y divide-(--border) pt-2 sm:hidden">
        {notables.map((item) => (
          <li key={item.id}>
            <HighlightCard item={item} />
          </li>
        ))}
      </ul>
      <table className="mt-2 hidden w-full table-fixed border-collapse text-left sm:table">
        <caption className="sr-only">Season highlights</caption>
        <colgroup>
          <col className="w-[28%]" />
          <col className="w-[22%]" />
          <col className="w-[16%]" />
          <col className="w-[34%]" />
        </colgroup>
        <thead>
          <tr className="text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
            <th className="pb-1 font-semibold" scope="col">
              Stat
            </th>
            <th className="pb-1 font-semibold" scope="col">
              Manager
            </th>
            <th className="pb-1 font-semibold" scope="col">
              Value
            </th>
            <th className="pb-1 font-semibold" scope="col">
              Detail
            </th>
          </tr>
        </thead>
        <tbody>
          {notables.map((item) => (
            <HighlightTableRow key={item.id} item={item} />
          ))}
        </tbody>
      </table>
    </CollapsibleCard>
  );
}

function HighlightCard({ item }: { item: SeasonNotableDto }) {
  const body = (
    <div className="-mx-4 flex items-baseline justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <p className="text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
          {item.label}
        </p>
        <p className="mt-1 truncate font-medium text-(--text-primary)">{item.managerLabel}</p>
        <p className="mt-0.5 truncate text-xs text-(--text-secondary)">{item.detail}</p>
      </div>
      <p className="shrink-0 font-mono text-sm font-semibold tabular-nums text-(--text-primary)">
        {item.highlight.toFixed(1)}
      </p>
    </div>
  );

  if (!item.detailPath) return body;
  return (
    <Link to={item.detailPath} className="block hover:bg-(--surface-elevated)">
      {body}
    </Link>
  );
}

function HighlightTableRow({ item }: { item: SeasonNotableDto }) {
  return (
    <tr className="relative border-t border-(--border) hover:bg-(--surface-elevated)">
      <th className="py-3 pr-3 align-middle font-normal" scope="row">
        {item.detailPath ? (
          <Link to={item.detailPath} className="after:absolute after:inset-0">
            {item.label}
          </Link>
        ) : (
          item.label
        )}
      </th>
      <td className="py-3 pr-3 align-middle font-medium">{item.managerLabel}</td>
      <td className="py-3 pr-3 align-middle font-mono text-sm font-semibold tabular-nums">
        {item.highlight.toFixed(1)}
      </td>
      <td className="py-3 align-middle text-sm text-(--text-secondary)">{item.detail}</td>
    </tr>
  );
}
