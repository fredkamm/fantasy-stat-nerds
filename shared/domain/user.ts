import type { DataAvailability } from "./availability";
import type { ManagerId } from "./ids";

/** Domain model for a Sleeper person account (labels are mutable; id is not). */
export type SleeperUser = {
  managerId: ManagerId;
  username: string | null;
  displayName: string | null;
  avatar: string | null;
  isBot: boolean;
  availability: DataAvailability;
  /** Request-scoped raw payload reference for debugging — never persisted. */
  raw?: unknown;
};

export type Manager = {
  managerId: ManagerId;
  /** Latest known labels only — not identity. */
  username: string | null;
  displayName: string | null;
  avatar: string | null;
};
