import { describe, expect, it } from "vitest";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import { managerSelectOptions } from "./managerSelectOptions";

function card(
  managerId: string,
  membershipStatus: DirectoryManagerCard["membershipStatus"],
  displayName: string,
): DirectoryManagerCard {
  return {
    managerId,
    displayName,
    username: displayName.toLowerCase(),
    avatarUrl: null,
    teamName: null,
    membershipStatus,
    seasons: ["2024"],
    careerRecord: { wins: 0, losses: 0, ties: 0 },
    medianRecord: null,
    playoffRecord: { wins: 0, losses: 0, ties: 0 },
    missedPlayoffs: 0,
    championships: 0,
    awards: [],
    coOwnerSeasons: [],
  };
}

describe("managerSelectOptions", () => {
  it("groups current then alumni and pins the focus user", () => {
    const options = managerSelectOptions(
      [
        card("1", "current", "Mike"),
        card("2", "former", "Pat"),
        card("3", "current", "Tony"),
      ],
      "3",
    );
    expect(options.map((option) => option.value)).toEqual(["3", "1", "2"]);
    expect(options.map((option) => option.group)).toEqual([
      "Current",
      "Current",
      "Alumni",
    ]);
  });
});
