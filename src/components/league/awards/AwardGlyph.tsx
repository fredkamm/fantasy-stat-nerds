import type { ManagerAwardKind } from "../../../../shared/api/managerAwards";
import { cn } from "../../../lib/cn";
import { AwardMark } from "./AwardMarks";

const label: Record<"champion" | "runnerUp", string> = {
  champion: "Champion",
  runnerUp: "Second place",
};

const color: Record<"champion" | "runnerUp", string> = {
  champion: "text-[#c9a046]",
  runnerUp: "text-[#8a9aab]",
};

/** Compact award mark used beside a manager name. */
export function AwardGlyph({
  kind,
  className,
}: {
  kind: Extract<ManagerAwardKind, "champion" | "runnerUp">;
  className?: string;
}) {
  return (
    <span
      className={cn("inline-flex shrink-0", color[kind], className)}
      title={label[kind]}
      aria-label={label[kind]}
    >
      <AwardMark kind={kind} bare />
    </span>
  );
}
