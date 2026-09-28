import type { H2hMeetingDto } from "../../../shared/api/h2h";

export function meetingKey(meeting: H2hMeetingDto): string {
  return `${meeting.leagueSeasonId}-${meeting.week}-${meeting.managerAScore}-${meeting.managerBScore}`;
}
