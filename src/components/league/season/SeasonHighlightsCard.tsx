import { Link } from "react-router";
import type { SeasonNotableDto } from "../../../../shared/api/seasons";
import { cn } from "../../../lib/cn";
import { RowChevron } from "./SeasonMarks";
import { monoWide, panelEdge } from "./seasonChrome";

export function SeasonHighlightsCard({ notables }: { notables: SeasonNotableDto[] }) {
  return (
    <ul>
      {notables.map((item, index) => (
        <li key={item.id}>
          <HighlightRow item={item} index={index} count={notables.length} />
        </li>
      ))}
    </ul>
  );
}

function HighlightRow({
  item,
  index,
  count,
}: {
  item: SeasonNotableDto;
  index: number;
  count: number;
}) {
  const linked = Boolean(item.detailPath);
  const className = cn(
    "grid items-center gap-x-3 text-(--text-primary)",
    linked ? "grid-cols-[minmax(0,1fr)_auto_10px]" : "grid-cols-[minmax(0,1fr)_auto]",
    panelEdge(index, count),
    linked &&
      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)",
  );
  const body = (
    <>
      <span className={cn(monoWide, "col-span-full text-(--text-secondary)")}>
        {item.label}
      </span>
      <span className="font-display mt-1 min-w-0 truncate text-[17px] font-semibold tracking-[-0.02em]">
        {item.managerLabel}
      </span>
      <span className="font-display mt-1.5 text-right text-[15px] font-semibold tracking-[-0.02em]">
        {item.highlight.toFixed(1)}
      </span>
      {linked ? <RowChevron className="mt-1 justify-self-center" /> : null}
      <span className="col-span-2 mt-0.75 text-[13px] text-[#76879b]">{item.detail}</span>
    </>
  );

  if (!item.detailPath) return <div className={className}>{body}</div>;
  return (
    <Link to={item.detailPath} className={className}>
      {body}
    </Link>
  );
}
