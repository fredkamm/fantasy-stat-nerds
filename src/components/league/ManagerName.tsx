import { Link } from "react-router";
import { managerLabel } from "../../lib/format/managerLabel";

type ManagerNameProps = {
  leagueId: string;
  managerId: string;
  displayName?: string | null;
  username?: string | null;
};

export function ManagerName({
  leagueId,
  managerId,
  displayName,
  username,
}: ManagerNameProps) {
  const label = managerLabel({ displayName, username, managerId });
  return (
    <Link
      to={`/leagues/${leagueId}/managers/${managerId}`}
      className="text-inherit hover:text-(--accent)"
    >
      {label}
    </Link>
  );
}
