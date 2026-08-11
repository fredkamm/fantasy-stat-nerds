/**
 * Public Worker ↔ SPA contracts for cross-league player portfolio.
 * Current ownership only — not historical. Not persisted.
 */

import type { DiscoveryLeagueCard, DiscoveryUser } from "./discovery";

export type PortfolioLeagueOccurrence = {
  leagueSeasonId: string;
  name: string | null;
  season: string | null;
};

export type PortfolioShare = {
  playerId: string;
  fullName: string | null;
  position: string | null;
  team: string | null;
  shareCount: number;
  /** shareCount / leaguesDiscovered; null when no leagues discovered. */
  portfolioPercentage: number | null;
  leagues: PortfolioLeagueOccurrence[];
  metadataMissing: boolean;
};

export type PortfolioCoverage = {
  leaguesDiscovered: number;
  leaguesLoaded: number;
  leaguesFailed: number;
  failedLeagueIds: string[];
  /** Explicit X-of-Y disclosure when load was incomplete; null when complete. */
  disclosure: string | null;
};

export type PortfolioResponse = {
  user: DiscoveryUser;
  nflSeason: string | null;
  previousNflSeason: string | null;
  leagues: DiscoveryLeagueCard[];
  notes: string[];
  /** Always current_rosters — never historical ownership. */
  scope: "current_rosters";
  coverage: PortfolioCoverage;
  summary: {
    uniquePlayers: number;
    leaguesWithRoster: number;
  };
  shares: PortfolioShare[];
};
