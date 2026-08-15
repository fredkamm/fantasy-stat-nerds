import { Link } from "react-router";
import { managerLabel } from "../../lib/format/managerLabel";
import { cn } from "../../lib/cn";

type ManagerNameProps = {
  leagueId: string;
  managerId: string;
  displayName?: string | null;
  username?: string | null;
  className?: string;
};

export function ManagerName({
  leagueId,
  managerId,
  displayName,
  username,
  className,
}: ManagerNameProps) {
  const label = managerLabel({ displayName, username, managerId });
  return (
    <Link
      to={`/leagues/${leagueId}/managers/${managerId}`}
      className={cn("text-inherit hover:text-(--accent)", className)}
    >
      {label}
    </Link>
  );
}
