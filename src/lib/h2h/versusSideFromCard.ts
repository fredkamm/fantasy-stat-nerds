import type { H2hManagerOption } from "../../../shared/api/h2h";
import type { DirectoryManagerCard } from "../../../shared/api/overview";

export type H2hVersusSide = H2hManagerOption & {
  avatarUrl?: string | null;
  teamName?: string | null;
};

export function versusSideFromCard(
  managerId: string,
  cards: Map<string, DirectoryManagerCard>,
): H2hVersusSide | null {
  if (!managerId) return null;
  const card = cards.get(managerId);
  if (!card) {
    return {
      managerId,
      displayName: null,
      username: null,
      membershipStatus: "unresolved",
    };
  }
  return {
    managerId: card.managerId,
    displayName: card.displayName,
    username: card.username,
    membershipStatus: card.membershipStatus,
    avatarUrl: card.avatarUrl,
    teamName: card.teamName,
  };
}
