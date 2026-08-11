export type MockLeagueSummary = {
  id: string;
  name: string;
  season: string;
  teams: number;
  type: string;
};

export type MockUser = {
  username: string;
  displayName: string;
  initials: string;
  leagues: MockLeagueSummary[];
  portfolioPreview: Array<{ player: string; shares: number; positions: string }>;
};

export type MockMember = {
  id: string;
  name: string;
  initials: string;
  record: string;
  status: "current" | "former";
};

export type MockLeague = {
  id: string;
  name: string;
  season: string;
  founded: string;
  scoring: string;
  members: MockMember[];
  overviewStats: Array<{ label: string; value: string; detail?: string }>;
};

export const mockUser: MockUser = {
  username: "statnerd42",
  displayName: "Stat Nerd",
  initials: "SN",
  leagues: [
    {
      id: "lg-iron-crown",
      name: "Iron Crown Dynasty",
      season: "2025",
      teams: 12,
      type: "Dynasty",
    },
    {
      id: "lg-gridiron-lab",
      name: "Gridiron Lab",
      season: "2025",
      teams: 10,
      type: "Redraft",
    },
  ],
  portfolioPreview: [
    { player: "Ja'Marr Chase", shares: 2, positions: "WR" },
    { player: "Bijan Robinson", shares: 1, positions: "RB" },
    { player: "Josh Allen", shares: 1, positions: "QB" },
  ],
};

export const mockLeague: MockLeague = {
  id: "lg-iron-crown",
  name: "Iron Crown Dynasty",
  season: "2025",
  founded: "2018",
  scoring: "0.5 PPR",
  overviewStats: [
    { label: "Seasons", value: "8", detail: "Continuous series" },
    { label: "Champions", value: "6", detail: "Unique winners" },
    { label: "Active managers", value: "12" },
    { label: "Former managers", value: "9" },
  ],
  members: [
    {
      id: "mgr-ada",
      name: "Ada North",
      initials: "AN",
      record: "74-48",
      status: "current",
    },
    {
      id: "mgr-ben",
      name: "Ben Quill",
      initials: "BQ",
      record: "61-61",
      status: "current",
    },
    {
      id: "mgr-cleo",
      name: "Cleo Marsh",
      initials: "CM",
      record: "55-40",
      status: "former",
    },
  ],
};

export const mockManager = {
  id: "mgr-ada",
  name: "Ada North",
  initials: "AN",
  teamName: "North Stars",
  careerRecord: "74-48-1",
  playoffRecord: "12-7",
  championships: 2,
  finishes: [
    { season: "2024", place: "1st" },
    { season: "2023", place: "4th" },
    { season: "2022", place: "2nd" },
  ],
};

export const mockH2H = {
  a: "Ada North",
  b: "Ben Quill",
  career: "9-6",
  playoff: "2-1",
  avgMargin: "+4.8",
  rivalryNote: "Frequent late-season meetings with competitive margins.",
};

export const mockSeason = {
  year: "2024",
  champion: "Ada North",
  runnerUp: "Ben Quill",
  regularSeasonLeader: "Ada North",
  weeks: [
    { week: 1, matchup: "Ada North def. Ben Quill", score: "128.4 – 111.2" },
    { week: 2, matchup: "Cleo Marsh def. Ada North", score: "119.0 – 117.5" },
  ],
};

export const mockPlayer = {
  id: "pl-chase",
  name: "Ja'Marr Chase",
  position: "WR",
  team: "CIN",
  ownership: [
    { season: "2025", manager: "Ada North", weeks: "1–current" },
    { season: "2024", manager: "Ada North", weeks: "1–17" },
    { season: "2023", manager: "Ben Quill", weeks: "1–14" },
  ],
};

export const mockDraft = {
  year: "2025",
  type: "Rookie draft",
  picks: [
    { round: 1, pick: 1, manager: "Ben Quill", player: "Ashton Jeanty" },
    { round: 1, pick: 2, manager: "Ada North", player: "Tetairoa McMillan" },
    { round: 2, pick: 1, manager: "Ada North", player: "TreVeyon Henderson" },
  ],
};

export const mockSettingsHistory = [
  { season: "2025", change: "Taxi squad expanded to 4" },
  { season: "2023", change: "Moved to 0.5 PPR" },
  { season: "2021", change: "Added FAAB waivers ($100)" },
  { season: "2018", change: "League founded — standard scoring" },
];
