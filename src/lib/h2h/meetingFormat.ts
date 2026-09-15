import type { H2hMeetingDto } from "../../../shared/api/h2h";

export function meetingKey(meeting: H2hMeetingDto): string {
  return `${meeting.leagueSeasonId}-${meeting.week}-${meeting.managerAScore}-${meeting.managerBScore}`;
}

export function outcomeLabel(
  outcome: H2hMeetingDto["outcomeForA"],
  nameA: string,
): string {
  if (outcome === "win") return `${nameA} win`;
  if (outcome === "loss") return `${nameA} loss`;
  return "Tie";
}

export function outcomeClass(outcome: H2hMeetingDto["outcomeForA"]): string {
  if (outcome === "win") return "text-(--success)";
  if (outcome === "loss") return "text-(--danger)";
  return "text-(--text-primary)";
}
