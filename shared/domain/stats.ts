import type { DataAvailability, MaybeValue } from "./availability";
import type { ManagerId, PlayerId } from "./ids";

export type PlayerShare = {
  playerId: PlayerId;
  shareCount: number;
  leagueSeasonIds: string[];
  positions: string[];
};

export type UserPortfolio = {
  managerId: ManagerId;
  shares: PlayerShare[];
  availability: DataAvailability;
};

export type RecordLine = {
  wins: MaybeValue<number>;
  losses: MaybeValue<number>;
  ties: MaybeValue<number>;
};

export type ManagerCareerStats = {
  managerId: ManagerId;
  regularSeason: RecordLine;
  pointsFor: MaybeValue<number>;
  pointsAgainst: MaybeValue<number>;
  seasonsPlayed: MaybeValue<number>;
  availability: DataAvailability;
};

export type PlayoffStats = {
  managerId: ManagerId;
  playoff: RecordLine;
  championships: MaybeValue<number>;
  availability: DataAvailability;
};

export type RivalryResult = {
  managerAId: ManagerId;
  managerBId: ManagerId;
  career: RecordLine;
  playoff: RecordLine;
  meetings: MaybeValue<number>;
  availability: DataAvailability;
};
