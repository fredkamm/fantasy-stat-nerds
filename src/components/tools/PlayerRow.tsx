import type { ReactNode } from "react";
import { PlayerAvatar } from "../league/PlayerAvatar";

export function PlayerName({
  name,
  meta,
  variant,
}: {
  name: string;
  meta?: string | null;
  variant: "title" | "swap";
}) {
  if (variant === "swap") {
    return (
      <p className="truncate text-sm text-(--text-primary)">
        {name}
        {meta ? <span className="text-(--text-secondary)"> {meta}</span> : null}
      </p>
    );
  }
  return (
    <p className="truncate font-semibold text-(--text-primary)">
      {name}
      {meta ? <span className="font-normal text-(--text-secondary)"> {meta}</span> : null}
    </p>
  );
}

export function PlayerRow({
  name,
  meta,
  detail,
  trailing,
  variant,
  playerId,
  position,
  team,
}: {
  name: string;
  meta?: string | null;
  detail?: string;
  trailing?: ReactNode;
  variant: "injury" | "swap";
  playerId?: string | null;
  position?: string | null;
  team?: string | null;
}) {
  const Tag = variant === "swap" ? "li" : "div";
  const showAvatar = variant === "injury" && playerId != null;
  return (
    <Tag
      className={
        variant === "injury"
          ? "flex items-start justify-between gap-3 px-4 py-3"
          : "flex items-start justify-between gap-3"
      }
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        {showAvatar ? (
          <PlayerAvatar
            playerId={playerId}
            name={name}
            position={position}
            team={team}
            size={36}
          />
        ) : null}
        <div className="min-w-0">
          <PlayerName
            name={name}
            meta={meta}
            variant={variant === "swap" ? "swap" : "title"}
          />
          {detail ? (
            <p
              className={
                variant === "injury"
                  ? "mt-0.5 truncate text-sm text-(--text-secondary)"
                  : "text-sm text-(--text-secondary)"
              }
            >
              {detail}
            </p>
          ) : null}
        </div>
      </div>
      {trailing ? (
        variant === "injury" ? (
          <div className="shrink-0">{trailing}</div>
        ) : (
          trailing
        )
      ) : null}
    </Tag>
  );
}
